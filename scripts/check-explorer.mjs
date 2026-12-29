import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, sep } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { serve } from '../examples/html/benchmark/http.mjs';
import { kitOptions } from '../internal/contracts/packed.mjs';
import { catalog } from './catalog-examples.mjs';

const { examples, values } = kitOptions({
  quick: { type: 'boolean' },
  measure: { type: 'boolean' },
  brotli: { type: 'boolean' }
});
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const root = join(import.meta.dirname, '../playground-dist/kits');
const contents = new Map();
for (const item of readdirSync(root, {
  recursive: true,
  withFileTypes: true
})) {
  if (!item.isFile()) continue;
  const path = join(item.parentPath, item.name);
  contents.set(
    '/' +
      path
        .slice(root.length + 1)
        .split(sep)
        .join('/'),
    readFileSync(path)
  );
}
const encoding = values.brotli ? 'br' : 'gzip';
// A comparison must run the same code and styles as its standalone links.
const read = path => contents.get('/' + path).toString('utf8');
for (const { slug } of catalog) {
  for (const app of ['html', 'react', 'vue', 'solid', 'svelte', 'angular']) {
    const { js, css, markup } = JSON.parse(read(app + '/' + slug + '.json'));
    for (const kit of Object.keys(markup)) {
      const entry = app + '/' + kit + '-' + slug;
      const script = read(entry + '.html').match(/src="\.\/([^"]+\.js)"/)[1];
      assert.equal(
        js.map(row => row[kit]).join(''),
        read(app + '/' + script),
        entry
      );
      assert.equal(
        css.map(row => row[kit]).join(''),
        read('styles/' + kit + '-' + slug + '.css'),
        entry
      );
    }
  }
}
const site = await serve(contents, encoding, undefined, { cacheAssets: true });
const url = site.url + '/index.html';
const kits = ['kit95', 'kit2000', 'kitxp', 'kitvista'];
const apps = ['html', 'react', 'vue', 'solid', 'svelte', 'angular'];
const cases = values.quick
  ? catalog.filter(control =>
      ['window', 'date-picker', 'number-input', 'presence-group'].includes(
        control.slug
      )
    )
  : catalog;
const names = values['all-browsers']
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
const errors = [];

function watch(page) {
  page.setDefaultTimeout(15000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (!response.ok()) errors.push(response.status() + ' ' + response.url());
  });
  page.on('request', req => {
    if (!req.url().startsWith(site.url + '/'))
      errors.push('External request ' + req.url());
  });
}
async function ready(page, app, slug, expected = kits) {
  try {
    await page.waitForFunction(
      ({ app, slug, expected }) => {
        const frames = [...document.querySelectorAll('iframe')];
        return (
          frames.length === expected.length &&
          frames.every((frame, i) => {
            const kit = expected[i];
            const doc = frame.contentDocument;
            return (
              doc?.querySelector('html')?.dataset.app === app &&
              doc.documentElement.dataset.family === slug &&
              doc.querySelector('app-root [class*="' + kit + '-"]')
            );
          })
        );
      },
      { app, slug, expected }
    );
  } catch (err) {
    console.error(
      app,
      slug,
      errors,
      page.frames().map(frame => frame.url())
    );
    throw err;
  }
  await page.waitForFunction(() =>
    [...document.querySelectorAll('iframe')].every(frame => {
      const doc = frame.contentDocument;
      return (
        doc.documentElement.scrollHeight <= doc.documentElement.clientHeight + 1
      );
    })
  );
  assert.deepEqual(errors, []);
}

function sizes() {
  const failures = [];
  for (const frame of document.querySelectorAll('iframe')) {
    const doc = frame.contentDocument;
    const kit = frame.closest('section').dataset.kit;
    if (doc.querySelectorAll('h1').length !== 1)
      failures.push([frame.title, 'Missing example heading']);
    const theme = doc.documentElement.getAttribute('data-' + kit + '-theme');
    const material = frame.contentWindow
      .getComputedStyle(doc.body)
      .getPropertyValue('--' + kit + '-material');
    const width = doc.documentElement.clientWidth;
    if (
      !theme ||
      !material.trim() ||
      doc.documentElement.scrollWidth > width + 1
    )
      failures.push([
        frame.title,
        theme,
        material,
        width,
        doc.documentElement.scrollWidth
      ]);
  }
  return failures;
}

async function print(page, kit) {
  const window = page.frameLocator('[data-kit="' + kit + '"] iframe');
  const field = window.getByRole('spinbutton', { name: 'Copies' });
  const paper = window.getByLabel('Paper size', { exact: true });
  await paper.selectOption('Letter');
  await window.getByRole('button', { name: 'Increment' }).click();
  assert.equal(await field.inputValue(), '3');
  await window.getByRole('button', { name: 'Print', exact: true }).click();
  assert.equal(
    await window.locator('output').textContent(),
    'Preview: 3 × Letter'
  );
  await window.getByRole('button', { name: 'Reset' }).click();
  await window.getByRole('button', { name: 'Close print window' }).click();
  await window.getByRole('button', { name: 'Open print settings' }).click();
  assert.equal(await paper.inputValue(), 'A4');
  assert.equal(await field.inputValue(), '2');
}

async function navigation(browser) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 824 },
    reducedMotion: 'reduce'
  });
  watch(page);
  try {
    const before = site.snapshot();
    await page.goto(url);
    await ready(page, 'html', 'window');
    await page.waitForLoadState('networkidle');
    const after = site.snapshot();
    const requests = site.requests.slice(before.requests);
    assert.ok(
      !requests.some(
        ({ url }) =>
          apps.slice(1).some(app => url.startsWith('/' + app + '/')) ||
          url.endsWith('.txt')
      )
    );
    const body = requests.reduce((sum, req) => sum + req[encoding], 0);
    console.log(
      JSON.stringify({
        encoding,
        body,
        requests: requests.length,
        wire: after.total - before.total
      })
    );
    await page.locator('[data-kit="kitxp"] .source').click();
    await page.locator('#copy:enabled').waitFor();
    await page.locator('#file').selectOption('styles.css');
    assert.match(
      await page.locator('#source code').innerText(),
      /data:image\/svg\+xml/
    );
    await page.keyboard.press('Escape');
    await page.keyboard.press('/');
    await page.keyboard.type('number input');
    assert.equal(await page.locator('#controls a:visible').count(), 1);
    await page.keyboard.press('Enter');
    await ready(page, 'html', 'number-input');
    await page.locator('[data-kit="kitxp"] .source').click();
    await page.locator('#copy:enabled').waitFor();
    assert.match(
      await page.locator('#source code').innerText(),
      /kitxp\/number-input\/dom/
    );
    await page.locator('#file').selectOption('styles.css');
    assert.match(
      await page.locator('#source code').innerText(),
      /kitxp\/number-input.css/
    );
    assert.doesNotMatch(
      await page.locator('#source code').innerText(),
      /printer.svg/
    );
    await page.keyboard.press('Escape');
    const edited = page
      .frameLocator('[data-kit="kitvista"] iframe')
      .getByRole('spinbutton');
    await edited.fill('6');
    await page.locator('[data-kit="kitvista"] .focus').click();
    await ready(page, 'html', 'number-input', ['kitvista']);
    await page.locator('.contrast').click();
    await page
      .frameLocator('iframe')
      .locator('[data-kitvista-theme=highContrast]')
      .waitFor();
    assert.equal(await edited.inputValue(), '6');
    await page.locator('[data-kit="kitvista"] .focus').click();
    await ready(page, 'html', 'number-input');
    assert.equal(await edited.inputValue(), '6');
    await page.locator('[data-kit="kitvista"] .focus').click();
    await ready(page, 'html', 'number-input', ['kitvista']);
    await page.locator('#adapters a').filter({ hasText: 'Vue' }).click();
    await ready(page, 'vue', 'number-input', ['kitvista']);
    await page.reload();
    await ready(page, 'vue', 'number-input', ['kitvista']);
    await page.goBack();
    await ready(page, 'html', 'number-input', ['kitvista']);
    await page.locator('#guide').click();
    await page.locator('#docs[open]').waitFor();
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
async function checkRoster(page) {
  // A shrink-to-fit host can hide a person, grow to fit the overflow
  // button and then show the person again on every animation frame.
  const widths = await page.evaluate(async () => {
    const samples = [];
    for (let i = 0; i < 12; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      samples.push(
        [...document.querySelectorAll('iframe')].map(
          frame => frame.contentDocument.querySelector('main').offsetWidth
        )
      );
    }
    return samples.slice(-6);
  });
  for (const sample of widths) assert.deepEqual(sample, widths[0]);
}

async function gallery(browser, name) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 824 },
    reducedMotion: 'reduce'
  });
  watch(page);
  const failures = [];
  try {
    await page.goto(url);
    await ready(page, 'html', 'window');
    for (const app of apps) {
      for (const { slug } of cases) {
        await page.evaluate(
          hash => {
            location.hash = hash;
          },
          slug + '/' + app + '/all'
        );
        await ready(page, app, slug);
        failures.push(...(await page.evaluate(sizes)));
        if (slug === 'presence-group') await checkRoster(page);
        if (slug === 'window') for (const kit of kits) await print(page, kit);
      }
      console.log(name, app, cases.length * kits.length, 'previews');
    }
    await page.setViewportSize({ width: 320, height: 780 });
    await page.locator('#mobile').selectOption('date-picker');
    await ready(page, 'angular', 'date-picker');
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      320
    );
    failures.push(...(await page.evaluate(sizes)));
    assert.deepEqual(failures, []);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function measure(browser, app, kit) {
  let total = 0;
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 }
  });
  try {
    watch(page);
    const expected = kit === 'all' ? kits : [kit];
    for (const slug of ['window', 'date-picker', 'window']) {
      const before = site.snapshot();
      const hash = slug + '/' + app + '/' + kit;
      if (page.url() === 'about:blank') await page.goto(url + '#' + hash);
      else
        await page.evaluate(hash => {
          location.hash = hash;
        }, hash);
      await ready(page, app, slug, expected);
      // Switching examples replaces the frames. Count traffic on the
      // server, including requests that started before the old frame left.
      await page.waitForFunction(() =>
        [...document.querySelectorAll('iframe')].every(
          frame => frame.contentDocument?.readyState === 'complete'
        )
      );
      const deadline = Date.now() + 15000;
      let snapshot;
      do {
        assert.ok(Date.now() < deadline, 'Preview traffic did not stop');
        snapshot = site.snapshot().total;
        await delay(500);
      } while (site.snapshot().total !== snapshot);
      const after = site.snapshot();
      total += after.total - before.total;
      const requests = site.requests.slice(before.requests);
      const body = requests.reduce((sum, req) => sum + req[encoding], 0);
      assert.deepEqual(errors, []);
      for (const { url } of requests) {
        assert.ok(
          !url.endsWith('.txt') &&
            !apps.some(
              other => other !== app && url.startsWith('/' + other + '/')
            ),
          url
        );
        if (kit !== 'all')
          assert.ok(
            !url.endsWith('.json') &&
              !kits.some(other => other !== kit && url.includes(other + '-')),
            url
          );
      }
      console.log(
        JSON.stringify({
          app,
          kit,
          slug,
          encoding,
          requests: requests.length,
          body,
          wire: after.total - before.total
        })
      );
    }
    return total;
  } finally {
    await page.close();
  }
}
try {
  for (const name of names) {
    const browser = await engines[name].launch(
      name === 'chromium' && process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}
    );
    try {
      if (values.measure) {
        const totals = { all: 0, kit95: 0 };
        for (const app of apps)
          for (const kit of Object.keys(totals))
            totals[kit] += await measure(browser, app, kit);
        if (name === 'chromium') {
          // See docs/explorer-transfer.md for the six cold starts and twelve
          // navigations that count toward each budget.
          assert.ok(totals.all <= 690000, 'Comparison bytes: ' + totals.all);
          assert.ok(totals.kit95 <= 560000, 'Kit95 bytes: ' + totals.kit95);
        }
        continue;
      }
      await navigation(browser);
      await gallery(browser, name);
    } finally {
      await browser.close();
    }
  }
} finally {
  site.close();
}
