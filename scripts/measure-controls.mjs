import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';
import { checkControls } from './verify-examples.mjs';

const directory = process.argv[2];
if (!directory) {
  throw new Error('Pass the directory created by verify:package --examples.');
}
const examples = resolve(directory, 'examples');
const { chromium } = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const encoding = process.argv.includes('--brotli') ? 'br' : 'gzip';
const names = ['html', 'react', 'angular', 'vue', 'solid', 'svelte'];

function assets(name) {
  const dist = join(
    examples,
    name,
    'dist/controls',
    name === 'angular' ? 'browser' : ''
  );
  const files = new Map([['/', readFileSync(join(dist, 'index.html'))]]);
  for (const file of readdirSync(dist, { recursive: true })) {
    if (file.endsWith('.js') || file.endsWith('.css')) {
      files.set(
        '/' + file.split(sep).join('/'),
        readFileSync(join(dist, file))
      );
    }
  }
  return files;
}

async function measure(browser, name) {
  const server = await serve(assets(name), encoding);
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const errors = [];
  try {
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => errors.push(request.url()));
    page.on('response', response => {
      if (!response.ok()) errors.push(response.url());
    });
    await page.goto(server.url);
    await page.waitForLoadState('networkidle');
    const initial = server.snapshot();
    await checkControls(page);
    await page.waitForLoadState('networkidle');
    const total = server.snapshot();
    assert.deepEqual(errors, []);
    assert.ok(
      server.requests.every(
        request => request.method === 'GET' && request[encoding] > 0
      )
    );
    return { initial, total };
  } finally {
    await page.close();
    server.close();
  }
}

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: 'chrome' }
);
try {
  const runs = Object.fromEntries(names.map(name => [name, []]));
  for (let trial = 0; trial < 3; trial++) {
    for (const name of names) runs[name].push(await measure(browser, name));
  }
  console.log(
    JSON.stringify(
      { node: process.version, browser: browser.version(), encoding, runs },
      null,
      2
    )
  );
} finally {
  await browser.close();
}
