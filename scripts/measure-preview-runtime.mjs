import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';

assert.ok(process.argv[2], 'Pass the packed playground examples directory.');
const { chromium } = createRequire(
  resolve(process.argv[2], 'examples/html/package.json')
)('playwright-core');
const root =
  process.env.KIT95_PLAYGROUND ??
  join(import.meta.dirname, '../playground-dist');
const files = new Map();
for (const name of readdirSync(root, { recursive: true })) {
  if (/\.(css|js|html|txt|woff2)$/.test(name))
    files.set('/' + name.split(sep).join('/'), readFileSync(join(root, name)));
}
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
);
const encoding = process.argv.includes('--brotli') ? 'br' : 'gzip';
const cacheAssets = !process.argv.includes('--no-cache');
const site = await serve(files, encoding, undefined, { cacheAssets });
const sourceFirst = process.argv.includes('--source-first');
const reference = process.argv.includes('--reference');
const runtime = '/catalog/js/react-';
const apps = ['HTML', 'React', 'Vue', 'Angular', 'Solid', 'Svelte'];
let total = 0;
try {
  // Start with an empty browser cache for each adapter. Include the source
  // viewer and request headers. Isolate the shell and the default HTML app.
  for (const app of apps) {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 900 }
    });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (!response.ok()) errors.push(response.url());
    });
    const adapter = '/catalog/js/' + app.toLowerCase() + '-';
    const start = site.requests.length;
    let before = site.snapshot();
    async function record(step) {
      await page
        .getByRole('button', { name: 'Copy file', exact: true })
        .and(page.locator(':enabled'))
        .waitFor();
      const after = site.snapshot();
      const requests = site.requests.slice(before.requests);
      const sent = after.sent - before.sent,
        received = after.received - before.received;
      total += sent + received;
      const body = requests.reduce((sum, r) => sum + r[encoding], 0);
      assert.deepEqual(errors, []);
      const adapterRuntime = requests.filter(r =>
        r.url.startsWith(adapter)
      ).length;
      if (
        !process.env.KIT95_PLAYGROUND &&
        ['Angular', 'Vue', 'Solid', 'Svelte'].includes(app)
      ) {
        const firstUse = step === 'artwork' || step === 'activate';
        const newDocument = step !== 'open' && step !== 'source';
        assert.equal(
          adapterRuntime,
          Number(firstUse || (!cacheAssets && newDocument)),
          app + ' ' + step
        );
      }
      console.log(
        JSON.stringify({
          app,
          step,
          reference: reference || sourceFirst,
          encoding,
          cacheAssets,
          sent,
          received,
          total: sent + received,
          body,
          requests: requests.length,
          adapterRuntime,
          runtime: requests.filter(r => r.url.startsWith(runtime)).length
        })
      );
      before = after;
    }
    if (sourceFirst) {
      await page.goto(
        site.url + '/reference.html#' + app + '/source/date-picker'
      );
      await record('source');
      const responses = site.requests.slice(start);
      assert.equal(responses.length, 2);
      assert.equal(responses[0].url, '/reference.html');
      assert.ok(
        responses[1].url.startsWith(
          '/catalog/' + app.toLowerCase() + '/source/DatePicker.'
        )
      );
      await page.getByRole('button', { name: 'Run example' }).press('Enter');
      await page.frameLocator('iframe').getByRole('grid').waitFor();
      await record('activate');
      assert.equal(
        site.requests.slice(start).filter(r => r.url.startsWith(runtime))
          .length,
        app === 'React' ? 1 : 0
      );
      await page.close();
      continue;
    }
    if (reference) {
      await page.goto(site.url + '/reference.html#HTML/live/artwork');
    } else {
      await page.goto(site.url + '/index.html');
      await page.getByRole('button', { name: 'Adapters', exact: true }).click();
    }
    await page
      .frameLocator('iframe[title="HTML Artwork"]')
      .getByRole('tab', { name: 'General' })
      .waitFor();
    await record('open');
    if (app !== 'HTML') {
      if (reference) await page.locator('#app').selectOption({ label: app });
      else await page.getByRole('tab', { name: app, exact: true }).click();
      await page
        .frameLocator('iframe[title="' + app + ' Artwork"]')
        .getByRole('tab', { name: 'General' })
        .waitFor();
      await record('artwork');
    }
    for (const [slug, name, step] of [
      ['date-picker', 'DatePicker', 'calendar'],
      ['button', 'Button', 'button'],
      ['date-picker', 'DatePicker', 'revisit']
    ]) {
      await page.locator('#adapter-demo').selectOption(slug);
      const frame = page.frameLocator(
        'iframe[title="' + app + ' ' + name + '"]'
      );
      await frame
        .locator('app-root .kit95-' + slug)
        .first()
        .waitFor();
      await record(step);
    }
    const requests = site.requests.slice(start);
    if (!process.env.KIT95_PLAYGROUND) {
      // Without caching, the shell, Artwork and three React frames each
      // request the runtime. No other adapter needs it in its own frame.
      const expected = reference
        ? app === 'React'
          ? cacheAssets
            ? 1
            : 4
          : 0
        : !cacheAssets && app === 'React'
          ? 5
          : 1;
      assert.equal(
        requests.filter(r => r.url.startsWith(runtime)).length,
        expected
      );
    }
    if (cacheAssets) {
      const scripts = requests
        .filter(r => r.url.endsWith('.js'))
        .map(r => r.url);
      assert.equal(new Set(scripts).size, scripts.length);
    }
    await page.close();
  }
  if (
    !process.env.KIT95_PLAYGROUND &&
    cacheAssets &&
    !sourceFirst &&
    encoding === 'gzip'
  ) {
    // At 60c0adb the six workbench routes used 1,545,377 bytes together.
    // Keep Quick reference below half and the full workbench below 1.5 MB.
    const limit = reference ? 772688 : 1500000;
    assert.ok(total <= limit, `Six routes used ${total} bytes, limit ${limit}`);
  }
} finally {
  await browser.close();
  site.close();
}
