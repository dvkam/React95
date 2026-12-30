import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { release } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    browser: { type: 'string', default: 'msedge' },
    baseline: { type: 'string' },
    diagnostic: { type: 'boolean', default: false },
    scale: { type: 'string' },
    out: { type: 'string' },
    site: { type: 'string' }
  }
});
const { browser: channel, diagnostic, out, scale } = values;
const baseline =
  values.baseline &&
  JSON.parse(readFileSync(join(values.baseline, 'report.json'), 'utf8'));
assert.ok(
  positionals.length <= 1,
  'Pass at most one packed examples directory.'
);
assert.ok(out, 'Pass --out with a new directory for the results.');
assert.ok(['chrome', 'msedge'].includes(channel), 'Choose chrome or msedge.');
assert.ok(
  diagnostic || process.platform === 'win32',
  'Run on Windows or use --diagnostic for a headless smoke test.'
);
assert.ok(
  (diagnostic && !scale) || /^[1-9]\d{1,2}$/.test(scale),
  'Pass the Windows display percentage, for example --scale 125.'
);
const root = resolve(import.meta.dirname, '..');
const site = resolve(values.site ?? join(root, 'playground-dist/kits'));
assert.ok(
  existsSync(join(site, 'html/kit95-window.html')),
  'Build Kit Explorer or pass --site with the path to its kits directory.'
);
const require = createRequire(
  resolve(positionals[0] ?? root, 'examples/html/package.json')
);
const { chromium } = require('playwright-core');
const launch =
  diagnostic && process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel };
const origin = 'http://localhost';
const expected = {
  kit95: [18, 'Arial', 'Arial'],
  kit2000: [18, 'Tahoma', 'Tahoma'],
  kitxp: [28, 'Trebuchet MS', 'Tahoma'],
  kitvista: [27, 'Segoe UI', 'Segoe UI']
};
const errors = [];
const report = {
  mode: diagnostic ? 'headless diagnostic' : 'Windows desktop',
  date: new Date().toISOString(),
  platform: process.platform,
  release: release(),
  browser: launch.channel ?? 'custom Chromium',
  captureArgs: ['--disable-partial-raster'],
  expectedScale: scale ? Number(scale) : null,
  kits: {},
  errors
};

async function display() {
  const { currentScreen } = await window.getScreenDetails();
  return {
    locale: navigator.language,
    screen: [currentScreen.width, currentScreen.height],
    screenDpr: currentScreen.devicePixelRatio,
    window: [screenX, screenY, outerWidth, outerHeight],
    viewport: [innerWidth, innerHeight],
    pageDpr: devicePixelRatio,
    rootSize: getComputedStyle(document.documentElement).fontSize,
    finePointer: matchMedia('(pointer: fine)').matches,
    forcedColors: matchMedia('(forced-colors: active)').matches
  };
}

// Decode both PNGs in the same browser. PNG metadata and compression can
// change even when every pixel is identical.
async function compare([before, after]) {
  async function decode(data) {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, image.width, image.height);
  }
  const a = await decode(before);
  const b = await decode(after);
  if (a.width !== b.width || a.height !== b.height)
    return { previousSize: [a.width, a.height], size: [b.width, b.height] };
  let changed = 0;
  let maxDelta = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    let delta = 0;
    for (let c = i; c < i + 4; c++)
      delta = Math.max(delta, Math.abs(a.data[c] - b.data[c]));
    if (delta) changed++;
    maxDelta = Math.max(maxDelta, delta);
  }
  return { changed, pixels: a.width * a.height, maxDelta };
}

async function check(page, session, kit, [height, title, command]) {
  const fail = message => errors.push(kit + ' ' + message);
  const prefix = '.' + kit + '-window';
  const frame = page.locator(prefix);
  await page.goto(origin + '/html/' + kit + '-window.html');
  await frame.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const screen = await page.evaluate(display);
  const { screenDpr, pageDpr, rootSize, finePointer, forcedColors } = screen;
  if (![screenDpr, pageDpr].every(value => Number.isFinite(value) && value > 0))
    fail('The browser did not report both display ratios.');
  if (scale && Math.abs(100 * screenDpr - Number(scale)) > 0.1)
    fail('Display scale differs from ' + scale + '%.');
  if (Math.abs(screenDpr - pageDpr) > 0.001) fail('Check browser zoom.');
  if (!finePointer || forcedColors || rootSize !== '16px')
    fail('Use a mouse, normal colors and a 16px root font.');

  const { root } = await session.send('DOM.getDocument');
  async function text(selector, family) {
    const { nodeId } = await session.send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector
    });
    const { fonts } = await session.send('CSS.getPlatformFontsForNode', {
      nodeId
    });
    const style = await page.locator(selector).evaluate(node => {
      const { fontSize, fontWeight, fontFamily } = getComputedStyle(node);
      const range = document.createRange();
      range.selectNodeContents(node);
      const textWidth = range.getBoundingClientRect().width;
      const fits =
        range.getClientRects().length === 1 &&
        textWidth <= node.clientWidth + 1;
      return { fontSize, fontWeight, fontFamily, textWidth, fits };
    });
    if (!style.fits) fail('Text wraps or overflows in ' + selector);
    if (!fonts.some(font => font.glyphCount > 0))
      fail('No glyphs for ' + selector);
    if (
      !diagnostic &&
      fonts.some(font => font.familyName !== family || font.isCustomFont)
    )
      fail(
        `${selector} expected local ${family}, got ${fonts.map(font => font.familyName).join(', ')}`
      );
    return { ...style, expectedFamily: family, fonts };
  }

  const caption = await text(prefix + '-header > span', title);
  const print = await text('button[type=submit]', command);
  const boxes = {
    window: await frame.boundingBox(),
    header: await page.locator(prefix + '-header').boundingBox(),
    close: await page.locator(prefix + '-close').boundingBox(),
    print: await page.locator('button[type=submit]').boundingBox()
  };
  if (Math.abs(boxes.header.height - height) > 0.5)
    fail('Expected a ' + height + 'px caption.');
  for (const target of ['close', 'print']) {
    if (Math.min(boxes[target].width, boxes[target].height) < 24)
      fail(target + ' target below 24px.');
  }
  const capture = state =>
    frame.screenshot({
      path: join(out, kit + '-' + state + '.png'),
      animations: 'disabled',
      scale: 'device'
    });
  const png = await capture('window');
  const pixels = [png.readUInt32BE(16), png.readUInt32BE(20)];
  // Playwright expands a fractional crop to whole CSS pixels.
  for (const [index, side] of ['width', 'height'].entries())
    if (
      Math.abs(pixels[index] - boxes.window[side] * pageDpr) >
      2 * pageDpr + 1
    )
      fail('Unexpected PNG ' + side + '.');
  await page.locator('button[type=reset]').focus();
  // Let Reset paint before Tab. Combining the two focus changes in a
  // single paint can change the antialiasing on Reset's rounded corners.
  await page.evaluate(
    () =>
      new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
  await page.keyboard.press('Shift+Tab');
  if (!(await page.locator('button[type=submit]:focus-visible').count()))
    fail('Keyboard focus missed Print.');
  const focus = await capture('focus');
  const comparisons = {};
  if (baseline) {
    for (const [state, bytes] of [
      ['window', png],
      ['focus', focus]
    ]) {
      const name = kit + '-' + state + '.png';
      const before = readFileSync(join(values.baseline, name));
      const result = await page.evaluate(compare, [
        before.toString('base64'),
        bytes.toString('base64')
      ]);
      comparisons[state] = result;
      if (result.changed !== 0)
        fail(
          state +
            (result.changed
              ? ' changed pixels: ' + result.changed
              : ' changed size.')
        );
    }
  }
  return { screen, caption, print, boxes, pixels, comparisons };
}

// Ask Chromium to repaint the frame. Reusing parts of a previous frame
// changed a few antialiased edge pixels after a focus change in our tests.
const browser = await chromium.launch({
  ...launch,
  headless: diagnostic,
  args: report.captureArgs
});
try {
  report.version = browser.version();
  if (baseline) {
    assert.deepEqual(baseline.errors, [], 'Choose a passing baseline.');
    assert.deepEqual(report.captureArgs, baseline.captureArgs);
    for (const key of [
      'mode',
      'platform',
      'release',
      'browser',
      'version',
      'expectedScale'
    ])
      assert.equal(report[key], baseline[key], 'Baseline differs in ' + key);
  }
  mkdirSync(out);
  const page = await browser.newPage({ viewport: null });
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request =>
    errors.push('Failed to load ' + request.url())
  );
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (
      url.origin !== origin ||
      !/^\/(html\/|styles\/)?[\w-]+\.(html|css|js)$/.test(url.pathname)
    )
      return route.abort();
    return route.fulfill({ path: join(site, url.pathname) });
  });
  const session = await page.context().newCDPSession(page);
  const { targetInfo } = await session.send('Target.getTargetInfo');
  // ScreenDetailed reports the monitor scale independently of page zoom.
  await session.send('Browser.setPermission', {
    permission: { name: 'window-management' },
    setting: 'granted',
    browserContextId: targetInfo.browserContextId,
    origin
  });
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  for (const [kit, spec] of Object.entries(expected)) {
    report.kits[kit] = await check(page, session, kit, spec);
  }
} finally {
  await browser.close();
}
const file = join(out, 'report.json');
writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
console.log(report.mode, file);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
