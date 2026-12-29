import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';
import { catalog } from './catalog-examples.mjs';

assert.ok(
  process.argv[2],
  'Pass the packed directory used to build the playground.'
);
const require = createRequire(
  resolve(process.argv[2], 'examples/html/package.json')
);
const { chromium } = require('playwright-core');
const root = process.env.KIT95_CATALOG
  ? resolve(process.env.KIT95_CATALOG)
  : join(import.meta.dirname, '../playground-dist/catalog');
const files = new Map();
for (const name of readdirSync(root, { recursive: true })) {
  if (/\.(css|js|html)$/.test(name))
    files.set(
      '/catalog/' + name.split(sep).join('/'),
      readFileSync(join(root, name))
    );
}

// The default measures an uncached visit over a reused HTTP connection.
// --cache measures one ordered tour of all six adapters, with shared CSS.
const preferStatic = process.argv.includes('--prefer-static');
const cacheAssets = process.argv.includes('--cache');
const encoding = process.argv.includes('--brotli') ? 'br' : 'gzip';

// Request budgets for all 34 uncached previews of each shared runtime.
const requestLimit = { angular: 175, vue: 181, solid: 150, svelte: 150 };
const checkRequests =
  !cacheAssets && !preferStatic && !process.env.KIT95_CATALOG;
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
);
try {
  const server = await serve(files, encoding, undefined, { cacheAssets });
  try {
    const page = await browser.newPage({
      viewport: { width: 720, height: 800 }
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('response', response => {
      if (!response.ok()) errors.push(response.status() + ' ' + response.url());
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => errors.push(request.url()));
    // A cached tour visits each preview once. Later adapters can reuse a
    // component's stylesheet as well as their own framework runtime.
    for (const app of ['html', 'react', 'vue', 'angular', 'solid', 'svelte']) {
      const start = server.requests.length;
      for (const sample of catalog) {
        const { name, slug } = sample;
        const offline = Boolean(preferStatic && sample.offline);
        const path =
          '/catalog/' + (offline ? 'offline' : app) + '/' + slug + '.html';
        const before = server.snapshot();
        await page.goto(server.url + path);
        await page
          .locator(
            'html[data-component="' + slug + '"] app-root .kit95-' + slug
          )
          .first()
          .waitFor({ state: 'attached' });
        if (!offline)
          await page.evaluate(
            () => new Promise(resolve => requestAnimationFrame(resolve))
          );
        const styles = await page.evaluate(() =>
          Array.from(document.styleSheets)
            .filter(sheet => sheet.href && sheet.cssRules.length)
            .map(sheet => new URL(sheet.href).pathname)
        );
        assert.deepEqual(
          styles,
          offline ? [] : ['/catalog/styles/' + slug + '.css']
        );
        assert.deepEqual(errors, []);
        const after = server.snapshot();
        const requests = server.requests.slice(before.requests);
        assert.equal(requests[0]?.url, path);
        const body = { html: 0, js: 0, css: 0 };
        for (const request of requests) {
          const type = request.url.split('.').at(-1);
          assert.ok(
            Object.hasOwn(body, type) && request[encoding] > 0,
            request.url
          );
          body[type] += request[encoding];
        }
        if (offline) {
          assert.equal(requests.length, 1, path);
          assert.ok(body.html && !body.js && !body.css, path);
        } else
          assert.ok(body.html && body.js && (cacheAssets || body.css), path);
        if (!offline && !cacheAssets && !process.env.KIT95_CATALOG) {
          const measured = await page
            .locator('html')
            .getAttribute('data-' + encoding);
          assert.equal(Number(measured), body.js + body.css, path);
        }
        const sent = after.sent - before.sent;
        const received = after.received - before.received;
        console.log(
          JSON.stringify({
            app,
            control: name,
            offline,
            encoding,
            cacheAssets,
            requests: requests.length,
            sent,
            received,
            total: sent + received,
            body
          })
        );
      }
      const limit = requestLimit[app];
      if (checkRequests && limit) {
        const count = server.requests.length - start;
        assert.ok(
          count <= limit,
          `${app} previews made ${count} requests, limit ${limit}`
        );
      }
    }
  } finally {
    server.close();
  }
} finally {
  await browser.close();
}
