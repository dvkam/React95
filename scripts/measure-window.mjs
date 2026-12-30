import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempDisposableSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { unpackKit } from '../internal/contracts/packed.mjs';

const [examples, references, ...archives] = process.argv.slice(2);
assert.ok(
  archives.length,
  'Pass the packed examples directory, a directory of local reference images and one or more kit archives.'
);
const { chromium } = createRequire(
  resolve(examples, 'examples/html/package.json')
)('playwright-core');

// Coordinates start at the outer frame. The Vista reference is a full desktop.
const classicButton = { x: 245, y: 415, rows: 23 };
const samples = {
  kit95: {
    buttonsLeft: 353,
    size: [404, 448],
    runHeight: 163,
    x: 225,
    y: 0,
    rows: 26,
    button: classicButton,
    frame: [0, 0, 404, 21]
  },
  kit2000: {
    buttonsLeft: 353,
    size: [404, 448],
    runHeight: 179,
    x: 5,
    y: 4,
    columns: 345,
    button: classicButton,
    frame: [0, 0, 404, 21]
  },
  kitxp: {
    buttonsLeft: 352,
    size: [404, 455],
    runHeight: 186,
    x: 225,
    y: 0,
    rows: 29,
    button: { x: 246, y: 423, rows: 21 },
    frame: [0, 0, 404, 29]
  },
  kitvista: {
    buttonsLeft: 457,
    size: [1280, 1024],
    x: 130,
    y: 2,
    rows: 25,
    width: 170,
    reference: { x: 230, y: 102, width: 300 },
    button: { x: 272, y: 398, rows: 21, size: [452, 453] },
    frame: [100, 100, 506, 28]
  }
};

async function measure({
  capture,
  reference,
  control,
  strip,
  vista,
  icon,
  run
}) {
  async function decode(src, size) {
    const image = new Image();
    image.src = src;
    await image.decode();
    if (image.width !== size[0] || image.height !== size[1])
      throw new Error('Expected ' + size.join(' by ') + ' pixels');
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    return context;
  }

  function channels(
    context,
    { x, y, rows = 1, columns = 1, width = 1 },
    height = rows
  ) {
    if (
      x + columns * width > context.canvas.width ||
      y + height > context.canvas.height
    )
      throw new Error('Sample outside the captured image');
    const pixels = context.getImageData(x, y, width * columns, height).data;
    const result = [];
    for (let row = 0; row < rows; row++) {
      // Map the first and last samples to the button edges at any height.
      const offset =
        rows === height ? row : Math.round((row * (height - 1)) / (rows - 1));
      for (let col = 0; col < columns; col++) {
        const start = 4 * width * (offset * columns + col);
        for (let c = 0; c < 3; c++) {
          // Average each channel along a row to reduce JPEG noise in Vista.
          let sum = 0;
          for (let i = 0; i < width; i++) sum += pixels[start + 4 * i + c];
          result.push(sum / width);
        }
      }
    }
    return result;
  }

  function error(actual, expected) {
    const sum = actual.reduce(
      (total, value, i) => total + Math.abs(value - expected[i]),
      0
    );
    return sum / actual.length;
  }

  const original = await decode(reference, strip.size);
  const updated = await decode(capture, [404, 180]);
  // Compare the entire caption at native size, including text and buttons.
  function rectangle(source, rendered, [x, y, width, height], left = 0) {
    const expected = source.getImageData(x + left, y, width, height).data;
    const actual = rendered.getImageData(left, 0, width, height).data;
    let exact = 0;
    let difference = 0;
    for (let i = 0; i < actual.length; i += 4) {
      let delta = 0;
      for (let j = i; j < i + 3; j++)
        delta += Math.abs(expected[j] - actual[j]);
      if (delta === 0) exact++;
      difference += delta;
    }
    return { width, height, exact, error: difference / (width * height * 3) };
  }
  const windowImage = vista
    ? await decode(vista, [strip.frame[2], 180])
    : updated;
  const button = strip.button;
  const face = control ? await decode(control, button.size) : original;
  const {
    left,
    top,
    width: buttonWidth,
    height: buttonHeight
  } = document.querySelector('#cancel').getBoundingClientRect();
  if (
    buttonWidth !== 75 ||
    !Number.isInteger(buttonHeight) ||
    buttonHeight <= 0
  )
    throw new Error('Expected a 75 px wide button with a whole pixel height');
  return {
    caption: error(
      channels(updated, strip),
      channels(original, { ...strip, ...strip.reference })
    ),
    // Compare the same Vista strip at the archived dialog's native width.
    wideCaption: vista
      ? error(
          channels(windowImage, strip),
          channels(original, { ...strip, ...strip.reference })
        )
      : undefined,
    button: error(
      channels(
        updated,
        { x: left + 7, y: top, rows: button.rows },
        buttonHeight
      ),
      channels(face, button)
    ),
    height: buttonHeight,
    fullCaption: rectangle(original, windowImage, strip.frame),
    iconCaption: icon
      ? rectangle(
          original,
          await decode(icon, [strip.frame[2], 180]),
          strip.frame
        )
      : undefined,
    // Keep the entire height and 48 trailing pixels inside the frame.
    // Include the gap between buttons and the transparent target edges.
    captionButtons: {
      left: strip.buttonsLeft,
      ...rectangle(
        original,
        windowImage,
        [strip.frame[0], strip.frame[1], 48, strip.frame[3]],
        strip.buttonsLeft
      )
    },
    runCaption:
      run &&
      rectangle(
        await decode(run.reference, [347, strip.runHeight]),
        await decode(run.capture, [347, 180]),
        [0, 0, 347, strip.frame[3]]
      )
  };
}

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: 'chrome' }
);
try {
  for (const archive of archives) {
    using temp = mkdtempDisposableSync(join(tmpdir(), 'window-color-'));
    const kit = unpackKit(temp.path, archive);
    const strip = samples[kit];
    assert.ok(strip, kit);
    const ext = kit === 'kitvista' ? 'jpg' : 'png';
    const source = readFileSync(join(references, kit + '.' + ext));
    const control = strip.button.size
      ? readFileSync(join(references, kit + '-control.png'))
      : null;
    const local = createRequire(join(temp.path, 'app.js'));
    const css = ['themes/original', 'controls']
      .map(slug =>
        readFileSync(local.resolve(kit + '/' + slug + '.css'), 'utf8')
      )
      .join('\n');
    const page = await browser.newPage({
      viewport: { width: 404, height: 180 },
      deviceScaleFactor: 1
    });
    await page.setContent(`<!doctype html><html data-${kit}-theme="original">
      <meta charset="utf-8"><style>${css}
      body{margin:0;font:12px Arial,sans-serif}
      .${kit}-window{width:404px}
      .${kit}-window-header{display:flex;align-items:center}
      span{margin-inline-end:auto}
      #cancel{position:absolute;left:0;top:128px;width:75px}
      </style><div class="${kit}-window">
        <div class="${kit}-window-header" data-active="true">
          <span>Mouse Properties</span>
          <button class="${kit}-button" data-size="md" data-variant="default">?</button>
          <button class="${kit}-button ${kit}-window-close" data-size="md" data-variant="default">×</button>
        </div><div class="${kit}-window-content">Double-click speed</div>
      </div><button id="cancel" class="${kit}-button" data-size="md" data-variant="default">Cancel</button>`);
    const png = await page.screenshot();
    let vista, icon, iconDigest;
    if (kit === 'kitvista') {
      // The Ease of Access window has a single caption button and a wider frame.
      const width = strip.frame[2];
      await page.setViewportSize({ width, height: 180 });
      await page.locator('.kitvista-window').evaluate((el, width) => {
        el.style.setProperty('width', width + 'px');
        el.querySelector('span').replaceChildren('Ease of Access');
        el.querySelector('button').remove();
      }, width);
      vista =
        'data:image/png;base64,' + (await page.screenshot()).toString('base64');
      // Keep the plain title as the baseline. This example belongs to the app.
      const svg = readFileSync(
        new URL('../docs/caption-access.svg', import.meta.url)
      );
      iconDigest = createHash('sha256').update(svg).digest('hex');
      await page.locator('.kitvista-window-header span').evaluate(
        async (title, src) => {
          const image = new Image(16, 16);
          image.alt = '';
          image.src = src;
          await image.decode();
          title.setAttribute(
            'style',
            'display:flex;align-items:center;gap:4px;padding-inline-start:1px'
          );
          title.prepend(image);
        },
        'data:image/svg+xml;base64,' + svg.toString('base64')
      );
      icon =
        'data:image/png;base64,' + (await page.screenshot()).toString('base64');
    }
    const runPath = join(references, kit + '-run.png');
    let run;
    if (strip.runHeight && existsSync(runPath)) {
      const file = readFileSync(runPath);
      await page.setViewportSize({ width: 347, height: 180 });
      await page.locator('.' + kit + '-window').evaluate(el => {
        el.style.setProperty('width', '347px');
        el.querySelector('span').replaceChildren('Run');
      });
      run = {
        digest: createHash('sha256').update(file).digest('hex'),
        reference: 'data:image/png;base64,' + file.toString('base64'),
        capture:
          'data:image/png;base64,' +
          (await page.screenshot()).toString('base64')
      };
    }
    const result = await page.evaluate(measure, {
      run,
      capture: 'data:image/png;base64,' + png.toString('base64'),
      reference:
        'data:image/' +
        (ext === 'jpg' ? 'jpeg' : 'png') +
        ';base64,' +
        source.toString('base64'),
      control: control && 'data:image/png;base64,' + control.toString('base64'),
      vista,
      icon,
      strip
    });
    await page.close();
    console.log(
      JSON.stringify({
        kit,
        browser: browser.version(),
        reference: createHash('sha256').update(source).digest('hex'),
        control: control && createHash('sha256').update(control).digest('hex'),
        archive: createHash('sha256')
          .update(readFileSync(archive))
          .digest('hex'),
        runReference: run?.digest,
        iconDigest,
        ...result
      })
    );
  }
} finally {
  await browser.close();
}
