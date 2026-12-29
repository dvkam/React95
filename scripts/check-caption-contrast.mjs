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
  'Pass the packed examples directory and the KitXP and KitVista tarballs.'
);
const engines = createRequire(resolve(examples, 'examples/html/package.json'))(
  'playwright-core'
);
const packages = archives.map(path => {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'kit-caption-'));
  const kit = unpackKit(temp.path, path);
  assert.ok(['kitxp', 'kitvista'].includes(kit), kit);
  const read = file =>
    readFileSync(join(temp.path, 'node_modules', kit, file), 'utf8');
  const { name, exports } = JSON.parse(read('package.json'));
  const css = ['themes/original', 'themes/highContrast', 'controls']
    .map(slug => read(exports['./' + slug + '.css']))
    .join('\n');
  const sha256 = createHash('sha256').update(readFileSync(path)).digest('hex');
  return { name, css, sha256 };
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

async function check(browser, { name: kit, css }, hasTouch) {
  const page = await browser.newPage({
    viewport: { width: 840, height: 360 },
    hasTouch,
    reducedMotion: 'reduce'
  });
  try {
    const fixtures = [1, 2].flatMap(zoom =>
      [true, false].map(
        active =>
          `<section style="zoom:${zoom}" data-${kit}-theme="original">
       <div class="${kit}-window"><div class="${kit}-window-header" data-active="${active}">
       <span>General</span><button class="${kit}-button">?</button><button class="${kit}-button ${kit}-window-close">×</button>
       </div></div></section>`
      )
    );
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style>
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
      const minima = ['?', '×'].map(glyph =>
        Math.min(...details.filter(v => v.glyph === glyph).map(v => v.ratio))
      );
      process.stderr.write(
        `${name} ${kit.name} help ${minima[0].toFixed(3)} close ${minima[1].toFixed(3)}\n`
      );
      results.push({
        engine: name,
        version: browser.version(),
        kit: kit.name,
        sha256: kit.sha256,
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
  results.every(row => row.minima.every(n => n >= 4.5)),
  'Contrast below 4.5'
);
