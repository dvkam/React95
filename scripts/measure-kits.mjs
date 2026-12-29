import assert from 'node:assert/strict';
import { mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { build, version } from 'vite';

import { serve } from '../examples/html/benchmark/http.mjs';
import { checkChunk, unpackKit } from '../internal/contracts/packed.mjs';
import { angularConfig } from './preview-angular.mjs';

const {
  values,
  positionals: [directory, ...archives]
} = parseArgs({
  allowPositionals: true,
  options: { 'all-adapters': { type: 'boolean' }, brotli: { type: 'boolean' } }
});
assert.ok(
  directory,
  'Pass the directory created by verify:package --examples.'
);
const examples = resolve(directory, 'examples');
const { chromium } = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const apps = values['all-adapters']
  ? ['html', 'react', 'vue', 'solid', 'svelte', 'angular']
  : ['html', 'react'];
const encoding = values.brotli ? 'br' : 'gzip';

// Each kit gets the same field and its own mount. Shared routes import the
// very same modules as standalone builds, including the selected runtime.
function field(kit, app) {
  const component = kit + '/number-input/';
  const label = app === 'react' ? "'aria-label'" : 'ariaLabel';
  const imports = `
    import '${kit}/themes/original.css';
    import '${kit}/number-input.css';
    const host = document.getElementById('${kit}');
    const props = { ${label}:'Copies', name:'copies', defaultValue:2, min:0, step:2, max:5 };
  `;
  return (
    imports +
    {
      html: `
      import {mountNumberInput} from '${component}dom';
      mountNumberInput(host,props);`,
      react: `
      import {createElement} from 'react';
      import {createRoot} from 'react-dom/client';
      import {NumberInput} from '${component}react';
      createRoot(host).render(createElement(NumberInput,props));`,
      vue: `
      import {createApp,h} from 'vue';
      import {NumberInput} from '${component}vue';
      createApp(()=>h(NumberInput,props)).mount(host);`,
      solid: `
      import {createRoot} from 'solid-js';
      import {createNumberInputRef} from '${component}solid';
      createRoot(()=>createNumberInputRef(()=>props)(host));`,
      svelte: `
      import {attachNumberInput} from '${component}svelte/attachment';
      $effect.root(()=>attachNumberInput(()=>props)(host));`,
      angular: `
      import {ElementRef,signal,provideAppInitializer} from '@angular/core';
      import {createApplication} from '@angular/platform-browser';
      import {connectNumberInput} from '${component}angular';
      const setup = ()=>connectNumberInput(signal(new ElementRef(host)),()=>props);
      void createApplication({providers:[provideAppInitializer(setup)]});`
    }[app]
  );
}

const route = kits => kits.join('-') + '.html';

async function bundle(root, app, pages) {
  const extension = app === 'svelte' ? '.svelte.js' : '.js';
  const input = [];
  for (const kits of pages) {
    const file = join(root, route(kits));
    const forms = kits.map(
      kit => `<form id="${kit}" data-${kit}-theme="original"></form>`
    );
    const imports = kits.map(kit => `import './${kit}${extension}';`);
    writeFileSync(
      file,
      `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
      <title>Print</title>${forms.join('')}<script type="module">${imports.join('')}</script>`
    );
    input.push(file);
  }
  for (const kit of new Set(pages.flat()))
    writeFileSync(join(root, kit + extension), field(kit, app));

  const { output } = await build({
    root,
    ...(app === 'angular' ? angularConfig(root) : {}),
    logLevel: 'error',
    configFile: app === 'svelte' ? join(root, '../vite.config.ts') : false,
    build: {
      write: false,
      target: 'es2026',
      modulePreload: { polyfill: false },
      rolldownOptions: { input }
    }
  });
  const files = new Map();
  for (const item of output) {
    if (item.type === 'chunk' && app === 'angular')
      assert.ok(
        !Object.keys(item.modules).some(path =>
          path.includes('/@angular/compiler/')
        ),
        'Angular compiler in browser'
      );
    if (item.type === 'chunk' && pages.length === 1 && pages[0].length === 1)
      checkChunk(item, pages[0][0], app);
    files.set(
      '/' + item.fileName,
      item.type === 'chunk' ? item.code : item.source
    );
  }
  return files;
}

async function exercise(page, kits) {
  for (const kit of kits) {
    const form = page.locator('#' + kit);
    const input = form.getByRole('spinbutton', { name: 'Copies' });
    assert.equal(await input.inputValue(), '2');
    await form.getByRole('button', { name: 'Increment' }).press('Enter');
    assert.deepEqual(
      await form.evaluate(node => {
        const field = node.querySelector(
          '.' + node.id + '-number-input__field'
        );
        const style = getComputedStyle(field);
        return [
          style.display,
          Boolean(style.getPropertyValue('--' + node.id + '-material').trim()),
          node.elements.copies.value,
          new FormData(node).get('copies')
        ];
      }),
      ['flex', true, '4', '4']
    );
  }
}

async function measure(browser, root, app, pages) {
  const files = await bundle(root, app, pages);
  const site = await serve(files, encoding, undefined, { cacheAssets: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (!response.ok()) errors.push(response.url());
  });
  page.setDefaultTimeout(7500);
  try {
    const fetched = new Set();
    const journey = [...pages, pages.at(-1)];
    for (const [i, kits] of journey.entries()) {
      // A regular navigation reuses fresh assets. Reload can force validation.
      if (i === pages.length) await page.goto('about:blank');
      const before = site.snapshot();
      await page.goto(site.url + '/' + route(kits));
      await exercise(page, kits);
      assert.deepEqual(errors, []);
      const after = site.snapshot();
      const requests = site.requests.slice(before.requests);
      const bytes = { html: 0, css: 0, js: 0 };
      for (const request of requests) {
        const type = request.url.split('.').at(-1);
        assert.ok(Object.hasOwn(bytes, type));
        assert.ok(!fetched.has(request.url), 'Repeated asset ' + request.url);
        if (type !== 'html') fetched.add(request.url);
        for (const other of pages.at(-1)) {
          if (!kits.includes(other))
            assert.ok(
              !files.get(request.url).includes(other + '-'),
              'Loaded ' + other + ' early'
            );
        }
        bytes[type] += request[encoding];
      }
      if (i === pages.length)
        assert.equal(requests.length, 1, 'Expected a cached revisit');
      else assert.ok(bytes.js && bytes.css, 'Missing script or stylesheet');
      console.log(
        JSON.stringify({
          app,
          encoding,
          build: pages.length === 1 ? 'standalone' : 'shared',
          visit: i === 0 ? 'cold' : i === pages.length ? 'repeat' : 'add',
          kits,
          ...bytes,
          body: bytes.html + bytes.css + bytes.js,
          requests: requests.length,
          wire: after.total - before.total
        })
      );
    }
  } finally {
    await page.close();
    site.close();
  }
}

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
);
try {
  console.error(
    `Node ${process.version}, Vite ${version}, Chromium ${browser.version()}`
  );
  for (const app of apps) {
    using scratch = mkdtempDisposableSync(join(examples, app, 'kit-bytes-'));
    const root = scratch.path;
    const kits = ['kit95', ...archives.map(path => unpackKit(root, path))];
    assert.equal(new Set(kits).size, kits.length, 'Duplicate kit');
    const pages = [kits.slice(0, 1)];
    if (kits.length > 1) pages.push(kits.slice(0, 2));
    if (kits.length > 2) pages.push(kits);
    for (const kit of kits) await measure(browser, root, app, [[kit]]);
    for (const group of pages.slice(1))
      await measure(browser, root, app, [group]);
    if (pages.length > 1) await measure(browser, root, app, pages);
  }
} finally {
  await browser.close();
}
