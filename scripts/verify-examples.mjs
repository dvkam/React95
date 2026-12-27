import assert from 'node:assert/strict';
import { cpSync, mkdirSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';

import { extractTarGz, runPackageManager } from './portable.mjs';

const examples = {
  html: [],
  react: ['react', 'react-dom'],
  vue: ['vue'],
  solid: ['solid-js'],
  svelte: ['svelte'],
  angular: ['@angular/core']
};

function checkPeers(directory, expected) {
  // Resolve from the installed package, where pnpm links optional peers.
  const require = createRequire(
    realpathSync(join(directory, 'node_modules/kit95/package.json'))
  );
  const peers = [...Object.values(examples).flat(), 'styled-components'];
  for (const peer of peers) {
    if (expected.includes(peer)) require.resolve(peer);
    else
      assert.throws(
        () => require.resolve(peer),
        { code: 'MODULE_NOT_FOUND' },
        `Unexpected peer ${peer}`
      );
  }
}

async function checkValue(input, expected) {
  // Angular can commit a controlled value on the next animation frame.
  await input
    .page()
    .waitForFunction(
      ([field, value]) => field.value === value,
      [await input.elementHandle(), expected]
    );
  const values = await input.evaluate(field => [
    field.value,
    field.validity.valid,
    new FormData(field.form).get(field.name)
  ]);
  assert.deepEqual(values, [expected, true, expected]);
}

async function checkNumbers(page, name) {
  const html = name === 'html';
  const input = page
    .locator(html ? '#amount' : 'input[step="2"][max="5"]:visible')
    .first();
  const control = page.locator('.kit95-number-input').filter({ has: input });
  await checkValue(input, html ? '0' : '4');
  const display = await control
    .locator('.kit95-number-input__field')
    .evaluate(element => getComputedStyle(element).display);
  assert.equal(display, 'flex', 'NumberInput CSS did not load');
  await control.getByRole('button', { name: 'Increment' }).click();
  await checkValue(input, html ? '1' : '4');
  await control.getByRole('button', { name: 'Decrement' }).click();
  await checkValue(input, html ? '0' : '2');
  await input.press('ArrowUp');
  await checkValue(input, html ? '1' : '4');
  if (html) {
    await input.evaluate(field => field.form.reset());
    await checkValue(input, '0');
    return;
  }
  await input.press('ArrowUp');
  await checkValue(input, '4');

  const fine = page.locator('input[step="0.001"]:visible');
  await fine.press('ArrowUp');
  await checkValue(fine, '0.001');
  await fine.evaluate(field => field.form.reset());
  // Svelte's example uses controlled values without an onreset handler.
  await checkValue(fine, name === 'svelte' ? '0.001' : '0');
}

async function checkTabs(page) {
  const selected = page.getByRole('tab', { selected: true }).first();
  const before = await selected.textContent();
  await selected.press('ArrowRight');
  const focused = page.locator('[role="tab"][aria-selected="true"]:focus');
  assert.notEqual(await focused.textContent(), before);
  await focused.press('ArrowLeft');
  assert.equal(await focused.textContent(), before);
}

async function checkBrowser(browser, name, dist) {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  // Serve only the production files. No server, dev middleware or downloads.
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== 'http://example.test') return route.abort();
    return route.fulfill({
      path: join(dist, pathname === '/' ? 'index.html' : pathname)
    });
  });
  await page.goto('http://example.test/');
  assert.deepEqual(errors, []);
  await checkNumbers(page, name);
  await checkTabs(page);
  assert.deepEqual(errors, []);
  await page.close();
}

export async function verifyExamples(archive, directory) {
  // Preserve the examples' locked file:../.. dependency, with only files
  // from the tarball available to install. Each gets its own node_modules.
  mkdirSync(directory);
  extractTarGz(archive, directory, { strip: 1 });
  for (const [name, peers] of Object.entries(examples)) {
    console.log(`Checking packed ${name} example`);
    const cwd = join(directory, 'examples', name);
    cpSync(join(import.meta.dirname, '..', 'examples', name), cwd, {
      recursive: true,
      filter: file =>
        !['.angular', 'node_modules', 'dist'].includes(basename(file))
    });
    const run = (...args) =>
      runPackageManager('pnpm', args, { cwd, stdio: 'inherit' });
    run('install', '--frozen-lockfile');
    checkPeers(cwd, peers);
    run('run', 'typecheck');
    run('run', 'build');
  }

  const require = createRequire(join(directory, 'examples/html/package.json'));
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : { channel: 'chrome' }
  );
  try {
    for (const name of Object.keys(examples)) {
      console.log(`Checking ${name} in Chromium`);
      const dist = name === 'angular' ? 'dist/browser' : 'dist';
      await checkBrowser(
        browser,
        name,
        join(directory, 'examples', name, dist)
      );
    }
  } finally {
    await browser.close();
  }
}
