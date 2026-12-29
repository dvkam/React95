import assert from 'node:assert/strict';
import { mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { JSDOM } from 'jsdom';
import { build } from 'vite';

import { kitOptions, unpackKit } from '../internal/contracts/packed.mjs';
import { serverSamples as defaults } from './check-server-controls.mjs';
import { writeHost } from './server-hosts.mjs';

const { examples, values } = kitOptions();
const consumer = createRequire(join(examples, 'html/package.json'));
const engines = consumer('playwright-core');
using loader = mkdtempDisposableSync(join(examples, 'html', 'load-'));
const entry = join(loader.path, 'consumer.mjs');
const kit = values.kit ? unpackKit(loader.path, values.kit) : 'kit95';
writeFileSync(entry, `export const load = name => import('${kit}/' + name);`);
const { load } = await import(pathToFileURL(entry).href);
const { renderControl } = await load('server');
const serverSamples = defaults.map(sample =>
  sample.slug === 'date-picker'
    ? { ...sample, name: 'mountDatePickerWithNativeMonth' }
    : sample
);
const fragments = new Map();
const server = new JSDOM();
try {
  for (const { slug, name, options } of serverSamples) {
    const mount = (await load(slug + '/dom'))[name];
    const doc = server.window.document;
    if (slug === 'tabs') {
      const panel = doc.createElement('div');
      panel.setAttribute('data-' + kit + '-slot', 'draft');
      panel.innerHTML =
        '<input form="editor" name="draft" value="Saved"><input form="editor" name="file" type="file">';
      fragments.set(
        slug,
        renderControl(doc, mount, {
          ...options,
          items: [{ ...options.items[0], panel }]
        })
      );
    } else fragments.set(slug, renderControl(doc, mount, options));
  }
} finally {
  server.window.close();
}

async function compile(app, root) {
  if (values.kit) assert.equal(unpackKit(root, values.kit), kit);
  writeHost(app, root, serverSamples, kit);
  const configFile =
    app === 'solid'
      ? join(root, '../editor/vite.config.js')
      : app === 'svelte'
        ? join(root, '../vite.config.ts')
        : false;
  const config = { root, configFile, logLevel: 'warn' };
  const dist = join(root, 'dist');
  await build({
    ...config,
    build: {
      target: 'es2026',
      outDir: dist,
      rolldownOptions: {
        input: join(root, 'client.js'),
        output: { entryFileNames: 'client.js', assetFileNames: '[name].[ext]' }
      }
    }
  });
  await build({
    ...config,
    build: {
      target: 'es2026',
      ssr: join(root, 'server.js'),
      outDir: join(root, 'ssr'),
      rolldownOptions: { output: { entryFileNames: 'server.mjs' } }
    }
  });
  const {
    render,
    html = '',
    bootstrap = ''
  } = await import(pathToFileURL(join(root, 'ssr/server.mjs')).href);
  const shell = `<!doctype html><html lang="en" data-${kit}-theme="original"><head>
    <title>Server controls</title><link rel="stylesheet" href="./client.css">${bootstrap}
    </head><body><form id="editor"></form><main>${html}</main><script type="module" src="./client.js"></script></body></html>`;
  let page = render ? await render(shell) : shell;
  // Fill each empty host on the server. No client-side HTML binding can
  // overwrite the input a visitor typed while the scripts were loading.
  for (const [slug, fragment] of fragments) {
    const host = new RegExp('<div[^>]* data-control="' + slug + '"[^>]*>');
    assert.match(page, host, slug);
    page = page.replace(host, open => open + fragment);
  }
  writeFileSync(join(dist, 'index.html'), page);
  return dist;
}

async function check(browser, root, javaScriptEnabled) {
  const page = await browser.newPage({ javaScriptEnabled });
  const failures = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type()))
      failures.push(message.text());
  });
  const scripts = Promise.withResolvers();
  await page.route('http://host.test/**', async route => {
    const request = route.request();
    if (request.resourceType() === 'script') await scripts.promise;
    if (request.resourceType() === 'image')
      return route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"/>'
      });
    const file = basename(new URL(request.url()).pathname) || 'index.html';
    if (file === 'favicon.ico') return route.fulfill({ status: 204 });
    return route.fulfill({ path: join(root, file) });
  });
  const controls = page.locator('[data-control]');
  const checkHosts = async () => {
    assert.deepEqual(
      await controls.evaluateAll(hosts =>
        hosts.map(host => [host.dataset.control, host.childElementCount])
      ),
      serverSamples.map(({ slug }) => [slug, 1])
    );
  };
  try {
    await page.goto('http://host.test/', { waitUntil: 'commit' });
    const text = page.locator('[data-control=text-input] textarea');
    await text.waitFor();
    await checkHosts();
    const year = page.locator('[data-control=date-picker] input[type=number]');
    await year.fill('2000');
    const month = page.locator('[data-control=date-picker] select');
    await month.selectOption('2');
    const folder = page.locator('[data-control=tree-view] summary').first();
    assert.equal(
      await folder.evaluate(node => node.closest('details').open),
      true
    );
    await folder.press('Enter');
    assert.equal(
      await folder.evaluate(node => node.closest('details').open),
      false
    );
    const box = page.locator('[data-control=checkbox] input');
    await box.press('Space');
    assert.equal(await box.isChecked(), false);
    const upload = page.locator(
      '[data-control=file-drop-field] input[type=file]'
    );
    await upload.setInputFiles({
      name: 'Draft.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Draft')
    });
    assert.equal(
      await upload.evaluate(node => node.files[0]?.name),
      'Draft.txt'
    );
    const draft = page.locator('[name=draft]');
    const file = page.locator('input[name=file]');
    await draft.fill('Notes');
    await file.setInputFiles({
      name: 'Early.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Early')
    });
    const nested = await draft.evaluateHandle(node => node);
    const query = page.locator('[data-control=token-field] [role=combobox]');
    await query.fill('Sam');
    await text.fill('Early edit');
    const before = await text.evaluateHandle(node => {
      node.setSelectionRange(1, 5, 'backward');
      return node;
    });
    if (!javaScriptEnabled) {
      await page.waitForLoadState();
      assert.deepEqual(failures, []);
      return;
    }
    const originals = await page.evaluateHandle(() =>
      Array.from(
        document.querySelectorAll('[data-control]'),
        host => host.firstElementChild
      )
    );
    scripts.resolve();
    await page.waitForLoadState();
    const button = page.locator('[data-control=button] button');
    await page
      .locator('[data-control=number-input] button:enabled')
      .first()
      .waitFor();
    await checkHosts();
    assert.equal(await month.inputValue(), '2');
    assert.equal(await year.inputValue(), '2000');
    assert.equal(
      await page
        .locator('[data-control=date-picker] [role=grid]')
        .getAttribute('aria-label'),
      'February 2000'
    );
    const branch = page
      .locator('[data-control=tree-view] [role=treeitem]')
      .first();
    assert.equal(await branch.getAttribute('aria-expanded'), 'false');
    const retained = await controls.evaluateAll(
      (hosts, nodes) =>
        hosts
          .filter((host, index) => host.firstElementChild === nodes[index])
          .map(host => host.dataset.control),
      originals
    );
    assert.deepEqual(retained.sort(), [
      'anchor',
      'button',
      'checkbox',
      'color-input',
      'file-drop-field',
      'number-input',
      'radio',
      'slider',
      'text-input'
    ]);
    assert.equal(
      await page.locator('main').getAttribute('data-picked'),
      'Draft.txt'
    );
    await upload.setInputFiles({
      name: 'Final.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Final')
    });
    assert.equal(
      await page.locator('main').getAttribute('data-picked'),
      'Draft.txtFinal.txt'
    );
    assert.equal(
      await text.evaluate(
        (field, saved) => field === saved && field === document.activeElement,
        before
      ),
      true
    );
    assert.deepEqual(
      await text.evaluate(field => [
        field.value,
        field.selectionStart,
        field.selectionEnd,
        field.selectionDirection
      ]),
      ['Early edit', 1, 5, 'backward']
    );
    assert.equal(await box.isChecked(), false);
    assert.equal(
      await draft.evaluate((node, original) => node === original, nested),
      true
    );
    assert.deepEqual(
      await draft.evaluate(node => {
        const data = new FormData(node.form);
        return [data.get('draft'), data.get('file').name];
      }),
      ['Notes', 'Early.txt']
    );
    assert.equal(await query.inputValue(), 'Sam');
    // Firefox commits fill through compositionend before the last input.
    await query.fill('Ada');
    await page.waitForFunction(
      () =>
        document.querySelector('[data-control=token-field] input')
          .defaultValue === 'Ada'
    );
    await query.pressSequentially('m!');
    assert.equal(await query.inputValue(), 'Adam');
    await query.press('Backspace');
    assert.equal(await query.inputValue(), 'Ada');
    await button.press('Enter');
    assert.equal(await page.locator('main').getAttribute('data-pressed'), '1');
    await checkHosts();
    assert.deepEqual(failures, []);
  } catch (error) {
    console.error(failures);
    throw error;
  } finally {
    scripts.resolve();
    await page.close();
  }
}

using work = new DisposableStack();
const roots = new Map();
for (const app of ['html', 'vue', 'solid', 'svelte', 'angular']) {
  const dir = work.use(mkdtempDisposableSync(join(examples, app, 'server-')));
  roots.set(app, await compile(app, dir.path));
}
for (const name of values['all-browsers']
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium']) {
  const browser = await engines[name].launch(
    name === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    for (const [app, root] of roots) {
      console.log(name, app);
      await check(browser, root, false);
      await check(browser, root, true);
      console.log(
        name,
        app,
        serverSamples.length,
        'server controls before and after attachment'
      );
    }
  } finally {
    await browser.close();
  }
}
