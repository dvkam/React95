import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';
import { kitOptions } from '../internal/contracts/packed.mjs';
import { sampleKey } from './control-budgets.mjs';

const { examples, values } = kitOptions();
assert.ok(
  !values.kit && !values['all-browsers'],
  'Pass only the packed example directory. This check compares all kits in Chromium.'
);
const { chromium } = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const root = resolve(import.meta.dirname, '../playground-dist/kits');
// Serve the same standalone examples as the Explorer's Open example link.
const content = new Map();
for (const item of readdirSync(root, {
  recursive: true,
  withFileTypes: true
})) {
  if (!item.isFile()) continue;
  const path = join(item.parentPath, item.name);
  const url = '/kits/' + relative(root, path).split(sep).join('/');
  content.set(url, readFileSync(path));
}
const site = await serve(content, 'gzip', undefined, { cacheAssets: true });
let browser;

const cases = {
  tabs: [
    ['ArrowRight', 'Paper'],
    ['ArrowLeft', 'General']
  ],
  'number-input': [
    ['ArrowUp', '3'],
    ['ArrowDown', '2']
  ]
};
async function run(kit, app, component, trial) {
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 720, height: 700 } });
  page.setDefaultTimeout(7500);
  page.on('request', req => {
    if (!req.url().startsWith(site.url + '/kits/')) errors.push(req.url());
  });
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', resp => {
    if (!resp.ok()) errors.push(resp.status() + ' ' + resp.url());
  });
  const samples = [];
  try {
    await page.goto(
      site.url + '/kits/' + app + '/' + kit + '-' + component + '.html'
    );
    assert.equal(await page.locator('html').getAttribute('data-kit'), kit);
    assert.equal(await page.locator('html').getAttribute('data-app'), app);
    assert.equal(
      await page.locator('html').getAttribute('data-family'),
      component
    );
    if (component === 'tabs') {
      await page.getByRole('tab', { name: 'General', selected: true }).focus();
    } else {
      const field = page.locator('input[name="copies"]');
      assert.equal(await field.inputValue(), '2');
      await field.focus();
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    // Leave the warmup pair out of the 20 measurements on this page.
    for (let i = 0; i < 11; i++) {
      for (const [key, expected] of cases[component]) {
        const observation = await sampleKey(page, key, expected, component);
        if (i > 0) samples.push(observation);
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({
        browser: browser.version(),
        kit,
        app,
        component,
        trial,
        samples
      })
    );
  } finally {
    await page.close();
  }
}
try {
  browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : { channel: 'chrome' }
  );
  for (let trial = 1; trial <= 3; trial++)
    for (const kit of ['kit95', 'kit2000', 'kitxp', 'kitvista'])
      for (const app of ['html', 'react', 'vue', 'angular', 'solid', 'svelte'])
        for (const component of Object.keys(cases))
          await run(kit, app, component, trial);
} finally {
  site.close();
  await browser?.close();
}
