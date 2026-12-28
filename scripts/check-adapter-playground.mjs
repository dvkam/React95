import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';

assert.ok(
  process.argv[2],
  'Pass the directory used to build the adapter playground.'
);
const examples = resolve(process.argv[2], 'examples');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const root = join(import.meta.dirname, '../playground-dist');
const files = new Map([['/', readFileSync(join(root, 'index.html'))]]);
for (const name of readdirSync(root, { recursive: true })) {
  if (/\.(css|js|woff2|html)$/.test(name))
    files.set('/' + name.split(sep).join('/'), readFileSync(join(root, name)));
}

async function check(browser) {
  const server = await serve(files, 'gzip');
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 }
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const previewRequests = () =>
    server.requests.filter(r => r.url.startsWith('/adapters/'));
  const selected = name =>
    page.getByRole('tab', { name, selected: true, exact: true });
  const field = page.getByRole('combobox', { name: 'Example file' });
  const frame = page.frameLocator('iframe');
  try {
    await page.goto(server.url);
    const open = page.getByRole('button', { name: 'Adapters', exact: true });
    await open.waitFor();
    assert.deepEqual(previewRequests(), []);
    await open.click();
    await selected('HTML').focus();
    for (const name of ['HTML', 'React', 'Vue', 'Angular', 'Solid', 'Svelte']) {
      if (name !== 'HTML') await page.keyboard.press('ArrowRight');
      await selected(name).waitFor();
      const slug = name.toLowerCase();
      await page
        .frameLocator('iframe[title="' + name + ' Artwork"]')
        .getByRole('tab', { name: 'General' })
        .waitFor();
      const assets = previewRequests().splice(-3);
      assert.equal(assets.length, 3);
      assert.ok(assets.every(r => r.url.startsWith('/adapters/' + slug + '/')));
      const paths = await field
        .locator('option')
        .evaluateAll(nodes => nodes.map(el => el.value));
      for (const path of paths) {
        await field.focus();
        await field.selectOption(path);
        assert.ok(await field.evaluate(node => node.matches(':focus')));
        const source = page.getByRole('textbox', {
          name: 'Source for ' + path
        });
        await page
          .getByRole('button', { name: 'Copy file' })
          .and(page.locator(':enabled'))
          .waitFor();
        assert.equal(
          await source.inputValue(),
          readFileSync(join(examples, path), 'utf8').replaceAll('\r\n', '\n')
        );
      }
      await frame.getByRole('tab', { name: 'General' }).press('ArrowRight');
      await frame.getByRole('tab', { name: 'Paper', selected: true }).waitFor();
      await selected(name).focus();
    }
    assert.equal(previewRequests().length, 18);
    await page.getByRole('button', { name: 'Restart app' }).click();
    await frame.getByRole('tab', { name: 'General', selected: true }).waitFor();
    await page.setViewportSize({ width: 320, height: 760 });
    assert.ok(
      await page
        .locator('.pg-main')
        .evaluate(node => node.scrollWidth <= node.clientWidth)
    );
    assert.deepEqual(errors, []);
    console.log(
      browser.browserType().name(),
      'checked six previews and their source files'
    );
  } finally {
    await page.close();
    server.close();
  }
}

for (const name of process.argv.includes('--all-browsers')
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium']) {
  const browser = await engines[name].launch(
    name === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
}
