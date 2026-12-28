import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'vite';

import { runPackageManager } from './portable.mjs';

const directory = process.argv[2];
if (!directory || directory.startsWith('--')) {
  throw new Error('Pass the directory created by verify:package --examples.');
}
const examples = resolve(directory, 'examples');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);

async function viteEditor(app) {
  const cwd = join(examples, app);
  const root = join(cwd, 'editor');
  const output = join(cwd, 'dist/editor');
  const server = join(cwd, 'dist/editor-server');
  const configFile =
    app === 'solid'
      ? join(root, 'vite.config.js')
      : join(cwd, 'vite.config.ts');
  const config = { root, configFile, logLevel: 'warn' };
  const options = { target: 'es2026', emptyOutDir: true };
  await build({
    ...config,
    build: {
      ...options,
      outDir: output,
      rollupOptions: {
        input: join(root, 'client.js'),
        output: { entryFileNames: 'client.js', assetFileNames: '[name].[ext]' }
      }
    }
  });
  await build({
    ...config,
    build: {
      ...options,
      ssr: join(root, 'server.js'),
      outDir: server,
      rollupOptions: { output: { entryFileNames: 'server.mjs' } }
    }
  });
  const { html, bootstrap = '' } = await import(
    pathToFileURL(join(server, 'server.mjs')).href
  );
  writeFileSync(
    join(output, 'index.html'),
    `<!doctype html>
<html lang="en" data-kit95-theme="original">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Print order</title>
    <link rel="stylesheet" href="./client.css">
    ${bootstrap}
  </head>
  <body>
    <main id="root">${html}</main>
    <script type="module" src="./client.js"></script>
  </body>
</html>`
  );
  return output;
}

async function angularEditor() {
  const cwd = join(examples, 'angular');
  const run = (...args) =>
    runPackageManager('pnpm', ['exec', ...args], { cwd, stdio: 'inherit' });
  run('ng', 'build', '--configuration', 'production,editor');
  run('ngc', '-p', 'editor/tsconfig.json');
  const { render } = await import(
    pathToFileURL(join(cwd, 'editor/server.js')).href
  );
  const output = join(cwd, 'dist/editor/browser');
  const index = join(output, 'index.html');
  writeFileSync(index, await render(readFileSync(index, 'utf8')));
  return output;
}

async function checkPage(browser, root, javaScriptEnabled) {
  const page = await browser.newPage({ javaScriptEnabled });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type()))
      errors.push(message.text());
  });
  // Let a visitor type before the framework starts.
  const scripts = Promise.withResolvers();
  if (!javaScriptEnabled) scripts.resolve();
  await page.route('http://editor.test/**', async route => {
    const request = route.request();
    if (request.resourceType() === 'script') await scripts.promise;
    const filename = basename(new URL(request.url()).pathname) || 'index.html';
    if (filename === 'favicon.ico') return route.fulfill({ status: 204 });
    return route.fulfill({ path: join(root, filename) });
  });

  try {
    await page.goto('http://editor.test/#panel-cover', { waitUntil: 'commit' });
    const map = page.getByLabel('Map notes');
    await map.waitFor();
    assert.equal(
      await page
        .getByRole('heading', { level: 1, name: 'Print order' })
        .count(),
      1
    );
    assert.equal(
      await page.getByRole('table', { name: 'Print order' }).count(),
      1
    );
    assert.equal(await page.getByRole('textbox').count(), 6);
    assert.equal(
      await page
        .getByRole('link', { name: 'Map' })
        .evaluate(node => getComputedStyle(node).display),
      'flex'
    );
    assert.equal(await page.getByRole('link').count(), 3);
    assert.equal(await page.getByRole('region').count(), 3);
    assert.equal(await page.getByRole('button').count(), 0);
    if (!javaScriptEnabled) {
      await page.getByRole('link', { name: 'Ticket' }).click();
      await page.waitForURL('http://editor.test/#panel-ticket');
      return;
    }
    await page.getByLabel('Cover title').fill('Draft');
    await map.fill('Edited');
    const before = await page.evaluateHandle(() => {
      document.activeElement.setSelectionRange(1, 4);
      return Array.from(document.querySelectorAll('input'));
    });
    scripts.resolve();
    await page.waitForLoadState();
    const tabs = page.getByRole('tablist', { name: 'Print notes' });
    await tabs.getByRole('tab', { name: 'Map', selected: true }).waitFor();
    const firstTab = name =>
      tabs
        .getByRole('tab')
        .first()
        .and(page.getByRole('tab', { name }))
        .waitFor();
    async function checkDrafts(notes, focus = 'notes-map', title = 'Draft') {
      const actual = await page.evaluate(fields => {
        const input = document.activeElement;
        const values = new FormData(document.querySelector('form'));
        return {
          retained: fields.every(
            field => field === document.getElementById(field.id)
          ),
          title: values.get('title-cover'),
          notes: values.get('notes-map'),
          focus: input.id,
          range: [input.selectionStart, input.selectionEnd]
        };
      }, before);
      assert.deepEqual(actual, {
        retained: true,
        title,
        notes,
        focus,
        range: [1, 4]
      });
    }
    await checkDrafts('Edited');
    await map.fill('Revised');
    await page.getByText('Edited Map notes').waitFor();
    const ignored = await map.evaluate(input => {
      input.setSelectionRange(1, 4);
      const send = options =>
        input.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'Enter',
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
            ...options
          })
        );
      const composing = send({ isComposing: true });
      const legacy = send({ keyCode: 229 });
      input.addEventListener('keydown', event => event.preventDefault(), {
        once: true
      });
      send({});
      return composing && legacy;
    });
    assert.ok(ignored, 'A composing input needs to keep its Enter key');
    await map.press('Control+Enter');
    await firstTab('Ticket');
    await checkDrafts('Revised');
    assert.deepEqual(await page.getByRole('rowheader').allTextContents(), [
      'Ticket',
      'Map',
      'Cover'
    ]);
    // Keep Map open even when the original URL names Cover and focus leaves the panel.
    const historyLength = await page.evaluate(() => history.length);
    await page.getByRole('button', { name: 'Reverse order' }).click();
    await firstTab('Cover');
    await tabs.getByRole('tab', { name: 'Map', selected: true }).waitFor();
    await page.getByLabel('Cover title').press('Control+Enter');
    await firstTab('Ticket');
    await tabs.getByRole('tab', { name: 'Map', selected: true }).waitFor();
    assert.equal(new URL(page.url()).hash, '#panel-cover');
    assert.equal(await page.evaluate(() => history.length), historyLength);
    await tabs.getByRole('tab', { name: 'Map' }).press('ArrowRight');
    await tabs.getByRole('tab', { name: 'Cover', selected: true }).waitFor();
    await page.getByRole('button', { name: 'Reverse order' }).click();
    await firstTab('Cover');
    const title = page.getByLabel('Cover title');
    await title.fill('Final');
    await page.getByText('Edited Cover title').waitFor();
    await title.evaluate(input => input.setSelectionRange(1, 4));
    await title.press('Control+Enter');
    await firstTab('Ticket');
    await checkDrafts('Revised', 'title-cover', 'Final');

    // A user can move on while the framework is still rendering.
    await title.evaluate(input => {
      input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          ctrlKey: true,
          bubbles: true,
          cancelable: true
        })
      );
      input.form.querySelector('button').focus();
    });
    await firstTab('Cover');
    assert.equal(
      await page
        .getByRole('button')
        .evaluate(button => button.matches(':focus')),
      true
    );
    assert.deepEqual(errors, []);
  } finally {
    scripts.resolve();
    await page.close();
  }
}

const outputs = new Map();
for (const app of ['vue', 'svelte', 'solid', 'angular']) {
  outputs.set(
    app,
    app === 'angular' ? await angularEditor() : await viteEditor(app)
  );
}
const browsers = process.argv.includes('--all-browsers')
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
for (const name of browsers) {
  const browser = await engines[name].launch(
    name === 'chromium'
      ? process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : { channel: 'chrome' }
      : {}
  );
  try {
    for (const [app, root] of outputs) {
      await checkPage(browser, root, false);
      await checkPage(browser, root, true);
      console.log(
        `${name} ${browser.version()} hydrated the ${app} print editor`
      );
    }
  } finally {
    await browser.close();
  }
}
