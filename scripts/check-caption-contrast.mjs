import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempDisposableSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { unpackKit } from '../internal/contracts/packed.mjs';

const [examples, ...archives] = process.argv.slice(2);
assert.ok(
  examples && archives.length,
  'Pass the packed examples directory and one or more kit tarballs.'
);
const engines = createRequire(resolve(examples, 'examples/html/package.json'))(
  'playwright-core'
);
const packages = archives.map(path => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'kit-caption-'));
  const kit = unpackKit(temp.path, path);
  assert.ok(['kit95', 'kit2000', 'kitxp', 'kitvista'].includes(kit), kit);
  const local = createRequire(join(temp.path, 'app.js'));
  const css = [
    'themes/original',
    'themes/highContrast',
    'controls',
    ...(kit === 'kitvista' ? ['glass'] : [])
  ]
    .map(slug => readFileSync(local.resolve(kit + '/' + slug + '.css'), 'utf8'))
    .join('\n');
  const sha256 = createHash('sha256').update(readFileSync(path)).digest('hex');
  return { name: kit, css, sha256 };
});

// Compare the rendered glyph with the same button containing a space.
// Ignore differences that only darken a shadow behind a white glyph.
async function measure({ buttons, image, blank }) {
  async function decode(data) {
    const img = new Image();
    img.src = 'data:image/png;base64,' + data;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, img.width, img.height);
  }
  function luminance(rgb) {
    const [r, g, b] = rgb
      .map(c => c / 255)
      .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  }
  const ink = await decode(image);
  const background = await decode(blank);
  return buttons.map(({ left, right, top, bottom, rgb }) => {
    const fg = luminance(rgb);
    let min = Infinity,
      pixels = 0,
      bg;
    for (let y = top; y < bottom; y++)
      for (let x = left; x < right; x++) {
        const k = (y * ink.width + x) * 4;
        const pixel = [0, 1, 2].map(i => background.data[k + i]);
        if (
          !pixel.some(
            (p, i) => (ink.data[k + i] - p) * Math.sign(rgb[i] - p) > 8
          )
        )
          continue;
        pixels++;
        const back = luminance(pixel);
        const ratio = Math.max(fg / back, back / fg);
        if (ratio < min) {
          min = ratio;
          bg = pixel;
        }
      }
    return { ratio: min, pixels, bg, rgb };
  });
}

async function check(
  browser,
  { name: kit, css },
  hasTouch,
  glass = false,
  rootSize = 16
) {
  const page = await browser.newPage({
    viewport: { width: 840, height: 440 },
    hasTouch,
    reducedMotion: 'reduce'
  });
  try {
    const fixtures = [1, 2].flatMap(zoom =>
      [true, false].map(
        active =>
          `<section style="zoom:${zoom}" data-${kit}-theme="original" data-kitvista-glass="${glass}">
       <div class="${kit}-window"><div class="${kit}-window-header" data-active="${active}">
       <span>General</span><button class="${kit}-button">?</button><button class="${kit}-button ${kit}-window-close">×</button>
       </div><div class="${kit}-window-content"></div></div></section>`
      )
    );
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}html{font-size:${rootSize}px}</style>
    <main style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${fixtures.join('')}</main>`);
    assert.equal(
      await page.evaluate(() => matchMedia('(pointer:coarse)').matches),
      hasTouch
    );
    const buttons = page.locator('button');
    const bounds = () =>
      buttons.evaluateAll(els =>
        els.map(e => {
          const { left, right, top, bottom } = e.getBoundingClientRect();
          return {
            left: Math.floor(left),
            right: Math.ceil(right),
            top: Math.floor(top),
            bottom: Math.ceil(bottom),
            rgb: getComputedStyle(e).color.match(/\d+/g).map(Number),
            hover: e.matches(':hover')
          };
        })
      );
    const items = await bounds();
    const minimum = hasTouch ? 44 : 24;
    for (const [i, rect] of items.entries()) {
      const size = minimum * (i < 4 ? 1 : 2);
      assert.ok(
        Math.min(rect.right - rect.left, rect.bottom - rect.top) >= size,
        kit + ' caption target below ' + size + 'px'
      );
    }
    assert.equal(items.length, 8);
    const details = [];
    for (let index = -1; index < items.length; index++) {
      if (index >= 0) {
        const { left, right, top, bottom } = items[index];
        await page.mouse.move((left + right) / 2, (top + bottom) / 2);
      }
      const rects = await bounds();
      assert.equal(
        rects.findIndex(r => r.hover),
        index
      );
      const image = await page.screenshot();
      await buttons.evaluateAll(els =>
        els.forEach(e => e.replaceChildren('\u00a0'))
      );
      assert.deepEqual(await bounds(), rects);
      const blank = await page.screenshot();
      await buttons.evaluateAll(els =>
        els.forEach((e, i) => e.replaceChildren(i % 2 ? '×' : '?'))
      );
      const samples = await page.evaluate(measure, {
        buttons: rects,
        image: image.toString('base64'),
        blank: blank.toString('base64')
      });
      for (const [i, sample] of samples.entries()) {
        if (index !== -1 && index !== i) continue;
        assert.ok(sample.pixels > 8, 'Missing glyph pixels');
        details.push({
          glyph: i % 2 ? '×' : '?',
          active: i % 4 < 2,
          zoom: i < 4 ? 1 : 2,
          hasTouch,
          rootSize,
          glass,
          hover: index !== -1,
          ...sample
        });
      }
    }
    return details;
  } finally {
    await page.close();
  }
}
// Use a short title, then wrap a long one under the same conditions. The
// pale end of a Windows 2000 caption must stay clear of both lines of text.
async function titles(browser, { name: kit, css }, glass) {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  try {
    const fixtures = [];
    for (const dir of ['ltr', 'rtl']) {
      for (const active of [true, false]) {
        for (const title of [
          'Print',
          'Print settings for the office colour printer on the second floor'
        ]) {
          fixtures.push(`<section dir="${dir}" data-${kit}-theme="original" data-kitvista-glass="${glass}">
          <div class="${kit}-window" style="width: 100%">
          <div class="${kit}-window-header" data-active="${active}">
          <span>${title}</span>
          <button class="${kit}-button">?</button><button class="${kit}-button ${kit}-window-close">×</button>
          </div><div class="${kit}-window-content"></div>
          </div></section>`);
        }
      }
    }
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}
      body{background:#000;display:grid;grid-template-columns:360px 218px;gap:12px}
      </style>${fixtures.join('')}`);
    const expectedGlass =
      glass &&
      (await page.evaluate(
        () =>
          matchMedia(
            '(forced-colors: none) and (prefers-reduced-transparency: no-preference)'
          ).matches && CSS.supports('backdrop-filter', 'blur(1px)')
      ));
    const spans = page.locator('span');
    const rects = await spans.evaluateAll(elements =>
      elements.map(el => {
        const header = el.parentElement;
        const frame = header.parentElement;
        const { top, left, right, bottom } = el.getBoundingClientRect();
        const bounds = header.getBoundingClientRect();
        const parent = frame.getBoundingClientRect();
        const buttons = [...header.querySelectorAll('button')].map(e =>
          e.getBoundingClientRect()
        );
        const rtl = getComputedStyle(header).direction === 'rtl';
        return {
          top: Math.floor(top),
          left: Math.floor(left),
          right: Math.ceil(right),
          bottom: Math.ceil(bottom),
          rgb: getComputedStyle(el).color.match(/\d+/g).map(Number),
          dir: rtl ? 'rtl' : 'ltr',
          active: header.dataset.active === 'true',
          lines: Math.round(
            (bottom - top) / parseFloat(getComputedStyle(el).lineHeight)
          ),
          clear: buttons.every(b =>
            rtl ? b.right <= left + 0.5 : b.left >= right - 0.5
          ),
          close: buttons[1].width,
          height: bounds.bottom - parent.top,
          overflow: header.scrollWidth - header.clientWidth,
          glass: getComputedStyle(frame)
            .getPropertyValue('backdrop-filter')
            .includes('blur')
        };
      })
    );
    const image = await page.screenshot();
    // Keep the text shadow, advances and line breaks in the blank frame.
    await spans.evaluateAll(elements =>
      elements.forEach(el => {
        el.style.setProperty('color', 'transparent');
      })
    );
    const blank = await page.screenshot();
    const samples = await page.evaluate(measure, {
      buttons: rects,
      image: image.toString('base64'),
      blank: blank.toString('base64')
    });
    return samples.map((sample, i) => {
      const r = rects[i];
      assert.equal(r.glass, expectedGlass, kit + ' transparency preference');
      const label =
        kit +
        ' ' +
        r.dir +
        ' ' +
        (r.active ? 'active' : 'inactive') +
        ' ' +
        (i % 2 ? 'long' : 'short');
      assert.ok(
        sample.pixels > 8 && r.clear && r.overflow <= 1,
        label + ' clipped or missing title'
      );
      assert.ok(
        i % 2 ? r.lines > 1 : r.lines === 1,
        label + ' line count ' + r.lines
      );
      if (i % 2 === 0) {
        const [height, close] = {
          kit95: [21, 24],
          kit2000: [21, 24],
          kitxp: [29, 24],
          kitvista: r.glass ? [27, 42] : [28, 28]
        }[kit];
        assert.ok(
          Math.abs(r.height - height) < 1,
          label + ' frame height ' + r.height
        );
        assert.equal(r.close, close, label + ' close width');
      }
      return { ...r, ...sample };
    });
  } finally {
    await page.close();
  }
}

const results = [];
for (const name of ['chromium', 'firefox', 'webkit']) {
  const browser = await engines[name].launch(
    name === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    for (const kit of packages) {
      const details = [
        ...(await check(browser, kit, false)),
        ...(await check(browser, kit, true))
      ];
      // Text scaling alone can push a symbol over the beveled edge.
      if (kit.name === 'kit95') {
        for (const size of [24, 32])
          details.push(...(await check(browser, kit, false, false, size)));
      }
      const text = await titles(browser, kit, false);
      if (kit.name === 'kitvista') {
        const effect = await titles(browser, kit, true);
        if (effect.every(item => item.glass)) {
          text.push(...effect);
          details.push(
            ...(await check(browser, kit, false, true)),
            ...(await check(browser, kit, true, true))
          );
        }
      }
      const titleMinimum = Math.min(...text.map(item => item.ratio));
      const minima = ['?', '×'].map(glyph =>
        Math.min(...details.filter(v => v.glyph === glyph).map(v => v.ratio))
      );
      process.stderr.write(
        `${name} ${kit.name} title ${titleMinimum.toFixed(3)} help ${minima[0].toFixed(3)} close ${minima[1].toFixed(3)}\n`
      );
      results.push({
        engine: name,
        version: browser.version(),
        kit: kit.name,
        sha256: kit.sha256,
        titleMinimum,
        text,
        minima,
        details
      });
    }
  } finally {
    await browser.close();
  }
}
process.stdout.write(JSON.stringify(results, null, 2) + '\n');
assert.ok(
  results.every(
    row => row.titleMinimum >= 4.5 && row.minima.every(n => n >= 4.5)
  ),
  'Contrast below 4.5'
);
