import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { chromium } from 'playwright-core';
import { version as vite } from 'vite';

import { buildStores } from './build.mjs';
import { serve } from './http.mjs';
import { clients, prerender } from './prerender.mjs';

const progressive = process.argv.includes('--progressive');
const includeFrameworks = progressive || process.argv.includes('--frameworks');
const encoding = process.argv.includes('--brotli') ? 'br' : 'gzip';
const output = resolve(
  import.meta.dirname,
  '../dist/benchmark',
  progressive ? 'progressive' : includeFrameworks ? 'frameworks' : '',
  encoding === 'br' ? 'brotli' : ''
);
const viewport = { width: 1280, height: 720 };
const trials = 5;

function readOrder(page) {
  return page.locator('form').evaluate(form => [...new FormData(form)]);
}

// Outside the timed runs, edit the HTML before the module can execute.
async function checkEarlyEdit(browser, files) {
  const server = await serve(files, encoding);
  const page = await browser.newPage({ viewport });
  const script = Promise.withResolvers();
  try {
    page.setDefaultTimeout(15000);
    await page.route('**/*.js', async route => {
      await script.promise;
      await route.continue();
    });
    await page.goto(server.url, { waitUntil: 'commit' });
    await page.getByRole('spinbutton', { name: 'Amount' }).fill('7');
    await page.getByText('Fast shipping').click();
    assert.deepEqual(await readOrder(page), [['amount', '7']]);
    assert.ok(await page.locator('.kit95-checkbox__checkmark').isHidden());
    assert.ok(await page.locator('.kit95-number-input__buttons').isHidden());
    assert.ok(await page.locator('.kit95-tabs').evaluate(list => list.inert));
    const buttons = await page.locator('[role=tab]').elementHandles();
    assert.equal(buttons.length, 3);
    script.resolve();
    await page.waitForLoadState('load');
    await page.getByRole('button', { name: 'Increment' }).click();
    assert.deepEqual(await readOrder(page), [['amount', '8']]);
    await page.getByRole('button', { name: 'Decrement' }).click();
    assert.deepEqual(await readOrder(page), [['amount', '7']]);
    assert.equal(
      await page
        .locator('.kit95-number-input__buttons [data-disabled]')
        .count(),
      0
    );
    for (const button of buttons) {
      assert.ok(
        await button.evaluate(node => node.isConnected),
        'Hydration replaced a tab'
      );
    }
  } finally {
    script.resolve();
    await page.close();
    server.close();
  }
}

async function interact(page, name, trial) {
  async function capture(state) {
    const png = await page.screenshot({ caret: 'hide' });
    const path = join(output, name + '-' + state + '.png');
    if (trial === 0) writeFileSync(path, png);
    const reference = readFileSync(join(output, 'root-' + state + '.png'));
    if (!png.equals(reference)) {
      writeFileSync(path, png);
      assert.fail('Screenshot differs from root: ' + path);
    }
  }

  async function checkTab(label, text) {
    const selected = page.getByRole('tab', { name: label, selected: true });
    const panel = page.getByRole('tabpanel', { name: label });
    await selected.waitFor();
    assert.ok(await selected.evaluate(tab => tab === document.activeElement));
    assert.equal(await page.getByRole('tabpanel').count(), 1);
    assert.equal(
      await selected.getAttribute('aria-controls'),
      await panel.getAttribute('id')
    );
    assert.equal((await panel.innerText()).replace(/\s+/g, ' '), text);
  }

  const order = await page.locator('form').elementHandle();
  const amount = page.getByRole('spinbutton', { name: 'Amount' });
  const shipping = page.getByRole('checkbox', { name: 'Fast shipping' });
  assert.deepEqual(await readOrder(page), [
    ['amount', '0'],
    ['shipping', 'fast']
  ]);
  assert.equal(await shipping.isChecked(), true);
  await capture('initial');

  await page.getByText('Fast shipping').click();
  assert.equal(await shipping.isChecked(), false);
  await page.getByRole('button', { name: 'Decrement' }).click();
  assert.equal(await amount.inputValue(), '0');
  await amount.fill('3');
  await page.getByRole('button', { name: 'Increment' }).click();
  assert.equal(await amount.inputValue(), '4');
  await page.getByRole('button', { name: 'Decrement' }).click();
  assert.equal(await amount.inputValue(), '3');

  await page.getByRole('tab', { name: 'Accessories' }).click();
  await checkTab('Accessories', 'Belts and bags');
  await capture('accessories');
  await page.getByRole('tab', { name: 'Clothing' }).click();
  await checkTab('Clothing', 'Shirts and jackets');
  await capture('clothing');
  await page.getByRole('tab', { name: 'Shoes' }).click();
  await checkTab('Shoes', 'Order Amount Fast shipping');
  assert.ok(
    await order.evaluate(form => form.isConnected),
    'Changing tabs replaced the order form'
  );
  await capture('shoes');
  await page.keyboard.press('ArrowLeft');
  await checkTab('Clothing', 'Shirts and jackets');
  await page.keyboard.press('Home');
  await checkTab('Shoes', 'Order Amount Fast shipping');
  assert.deepEqual(await readOrder(page), [['amount', '3']]);
  assert.equal(await shipping.isChecked(), false);
  await page.setViewportSize({ width: 320, height: 600 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  );
  await capture('narrow');
  await amount.press('ArrowUp');
  assert.equal(await amount.inputValue(), '4');
  await amount.press('ArrowDown');
  await amount.press('Enter');
  await shipping.press('Space');
  assert.deepEqual(await readOrder(page), [
    ['amount', '3'],
    ['shipping', 'fast']
  ]);
}

async function measure(browser, name, files, trial) {
  const server = await serve(files, encoding);
  try {
    const page = await browser.newPage({ viewport, serviceWorkers: 'block' });
    page.setDefaultTimeout(15000);
    const errors = [];
    const urls = [];
    page.on('request', request => urls.push(request.url()));
    page.on('requestfailed', request => errors.push(request.url()));
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(server.url);
    await page.waitForFunction(
      () => performance.getEntriesByName('store-ready').length
    );
    const readyMs = await page.evaluate(
      () => performance.getEntriesByName('store-ready')[0].startTime
    );
    await page.waitForLoadState('networkidle');
    assert.equal(
      await page.evaluate(
        () =>
          [...document.fonts].filter(font => font.status === 'loaded').length
      ),
      2
    );
    const initial = server.snapshot();
    await interact(page, name, trial);
    await delay(500);
    await page.close();
    const cumulative = server.snapshot();

    // Account for every browser request and every emitted asset, even a lazy chunk.
    assert.deepEqual(errors, []);
    assert.deepEqual(
      new Set(urls),
      new Set([...files.keys()].map(path => server.url + path))
    );
    assert.ok(server.requests.every(request => request.method === 'GET'));
    assert.equal(urls.length, server.requests.length);
    assert.equal(urls.length, files.size);
    assert.ok(cumulative.sent > 0);
    assert.ok(
      cumulative.received >
        server.requests.reduce((sum, r) => sum + r[encoding], 0)
    );
    return { readyMs, initial, cumulative, requests: server.requests };
  } finally {
    server.close();
  }
}

function median(values) {
  return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
}

mkdirSync(output, { recursive: true });
let stores = await buildStores(includeFrameworks, progressive);
const shellGzipBytes = progressive
  ? await (await import('./frameworks/shells.mjs')).shells()
  : undefined;
if (progressive)
  process.stdout.write(
    'Minimal client JS in gzip bytes ' + JSON.stringify(shellGzipBytes) + '\n'
  );
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH
});
try {
  if (progressive) {
    stores = await prerender(browser, stores, join(output, 'sites'));
    for (const client of clients) {
      if (client !== 'html')
        await checkEarlyEdit(
          browser,
          stores[client === 'root' ? 'island' : client + '-island']
        );
      await checkEarlyEdit(browser, stores[client + '-static']);
    }
  }
  await checkEarlyEdit(browser, stores.html);
  await checkEarlyEdit(browser, stores.server);
  const runs = Object.fromEntries(Object.keys(stores).map(name => [name, []]));
  for (let trial = 0; trial < trials; trial++) {
    for (const [name, files] of Object.entries(stores)) {
      runs[name].push(await measure(browser, name, files, trial));
    }
  }
  const report = {
    chromium: browser.version(),
    node: process.version,
    vite,
    viewport,
    shellGzipBytes,
    encoding,
    runs
  };
  writeFileSync(
    join(output, 'report.json'),
    JSON.stringify(report, null, 2) + '\n'
  );

  const totals = {};
  const html = median(runs.html.map(run => run.cumulative.total));
  for (const [name, samples] of Object.entries(runs)) {
    const initial = median(samples.map(run => run.initial.total));
    const total = median(samples.map(run => run.cumulative.total));
    totals[name] = total;
    const ready = median(samples.map(run => run.readyMs));
    const requests = median(samples.map(run => run.cumulative.requests));
    const change = (100 * (total / totals.root - 1)).toFixed(1);
    const comparison =
      name === 'html' ||
      name === 'server' ||
      name.endsWith('-static') ||
      name.endsWith('island')
        ? ''
        : `  HTML saves ${(100 * (1 - html / total)).toFixed(1)}%`;
    process.stdout.write(
      `${name}  ${requests} requests  ${initial} B initial  ${total} B cumulative  ${change}% vs root  ${ready.toFixed(1)} ms ready${comparison}\n`
    );
  }
  if (progressive) {
    for (const name of clients) {
      const size = totals[name + '-static'];
      process.stdout.write(
        name +
          ' static savings ' +
          (100 * (1 - size / totals[name])).toFixed(1) +
          '%\n'
      );
      assert.ok(size * 2 <= totals[name], name + ' missed the 50% target');
    }
  }
  for (const name of ['server', 'html']) {
    assert.ok(
      totals[name] * 2 <= totals.root,
      name + ' missed the 50% target against root'
    );
    if (encoding === 'gzip')
      assert.ok(
        totals[name] <= Math.floor(105291 / 2),
        name + ' exceeded the historical half-budget'
      );
  }
} finally {
  await browser.close();
}
