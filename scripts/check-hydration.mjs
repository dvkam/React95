import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { STANDALONE_CONTROLS } from './standalone-controls.ts';

const directory = process.argv[2];
if (!directory || directory.startsWith('--')) {
  throw new Error('Pass the directory created by verify:package --examples.');
}
const examples = resolve(directory, 'examples');
const react = join(examples, 'react');
const requireApp = createRequire(join(react, 'package.json'));
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const families = STANDALONE_CONTROLS.map(({ slug, smokeCheck, cssMarkers }) => {
  assert.ok(smokeCheck, 'Missing render fixture for ' + slug);
  return { slug, selector: cssMarkers[0], ...smokeCheck };
});

// The host sees the live value before React initializes the textarea.
// Keep the original default for form.reset(). See examples/hydration.md.
function captureDraft(root) {
  const field = root.querySelector('textarea[name="notes"]');
  const { defaultValue } = field;
  const events = new AbortController();
  const { signal } = events;
  let draft;
  function save() {
    const { value, selectionStart, selectionEnd, selectionDirection } = field;
    draft = { value, selectionStart, selectionEnd, selectionDirection };
  }
  save();
  field.addEventListener('input', save, { signal });
  field.form.addEventListener(
    'reset',
    event => {
      const afterReset = () => {
        if (!event.defaultPrevented && !signal.aborted) save();
      };
      queueMicrotask(() => {
        if (event.eventPhase) setTimeout(afterReset, 0);
        else afterReset();
      });
    },
    { signal }
  );

  return () => {
    if (signal.aborted) return;
    events.abort();
    if (
      !field.isConnected ||
      field.defaultValue !== defaultValue ||
      field.value !== defaultValue ||
      draft.value === defaultValue
    )
      return;
    field.value = draft.value;
    if (field === document.activeElement)
      field.setSelectionRange(
        draft.selectionStart,
        draft.selectionEnd,
        draft.selectionDirection
      );
  };
}

// Use the same component tree on the server and in the browser. Exercise
// composition and generated IDs with two copies of every family on one page.
function fixtureSource() {
  const imports = STANDALONE_CONTROLS.map(
    ({ slug, components }) =>
      `import { ${components.join(', ')} } from 'kit95/${slug}/react';`
  );
  const controls = families.map(({ component }) => component);
  return `
    import { createElement as h, useEffect, useLayoutEffect, useState } from 'react';
    ${imports.join('\n')}
    const fixtures = ${JSON.stringify(families)};
    const components = { ${controls.join(', ')} };
    const noop = () => {};
    const image = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="100"/%3E';

    function Sample({ fixture }) {
      const { component, props, children } = fixture;
      const [tab, select] = useState('General');
      switch (component) {
        case 'TabBody':
          return h('div', null,
            h(Tabs, { value: tab, onChange: select, 'aria-label': 'Settings' },
              h(Tab, { value: 'General' }, 'General'),
              h(Tab, { value: 'Paper' }, 'Paper')),
            h(TabBody, { role: 'tabpanel' }, tab));
        case 'Table':
          return h(Table, props,
            h(TableHead, null, h(TableRow, null,
              h(TableHeadCell, { onSort: noop, sort: 'asc' }, 'Name'))),
            h(TableBody, null, h(TableRow, null,
              h(TableDataCell, null, 'Letter.txt'))));
        case 'MenuList':
          return h(MenuList, props, h(MenuListItem, null, 'Open'), h(MenuListItem, null, 'Save'));
        case 'FileDropField':
          return h(FileDropField, { onPick: noop });
        case 'FilterBar':
          return h(FilterBar, { ...props, onRemove: noop, onClear: noop });
        case 'Select':
          return h(Select, { ...props, options: [{ value: '3', label: 'March' }] });
        case 'TextInput':
          return h('form', null,
            h(TextInput, { defaultValue: 'Title' }),
            h(TextInput, { ...props, name: 'notes' }));
        case 'TokenField':
          return h(TokenField, { ...props, onQueryChange: noop, onChange: noop });
        case 'TransferQueue':
          return h(TransferQueue, { onAction: noop,
            items: [{ id: 'a', name: 'Letter.txt', attemptId: 1, phase: 'queued' }] });
        case 'VersionCompare':
          return h(VersionCompare, { ...props, onRevealChange: noop,
            before: { ...props.before, src: image }, after: { ...props.after, src: image } });
        default:
          return h(components[component], props, children);
      }
    }

    export function App({ ready, restore = noop }) {
      useLayoutEffect(restore, [restore]);
      useEffect(() => { ready(); }, []);
      return ['original', 'highContrast'].map(theme =>
        h('section', { key: theme, 'data-kit95-theme': theme },
          fixtures.map(fixture =>
            h('div', { key: fixture.slug, 'data-family': fixture.slug },
              h(Sample, { fixture })))));
    }
  `;
}

async function buildFixture() {
  // Resolve all dependencies from the installed example, including Kit95's
  // optional React peers. Never bundle the checkout's source or React copy.
  const scratch = mkdtempSync(join(react, 'hydration-'));
  try {
    const app = join(scratch, 'app.mjs');
    const client = join(scratch, 'client.mjs');
    writeFileSync(app, fixtureSource());
    writeFileSync(
      client,
      `
      import { createElement } from 'react';
      import { hydrateRoot } from 'react-dom/client';
      import { App } from './app.mjs';
      const report = error => { window.issues.push(error.message); };
      window.issues = [];
      ${captureDraft.toString()}
      const root = document.getElementById('root');
      const restore = captureDraft(root);
      window.root = hydrateRoot(root,
        createElement(App, { restore, ready() { window.committed = true; } }),
        { onRecoverableError: report, onCaughtError: report, onUncaughtError: report });
    `
    );
    const { App } = await import(pathToFileURL(app).href);
    const { createElement } = requireApp('react');
    const { renderToString } = requireApp('react-dom/server');
    const markup = renderToString(createElement(App));
    const css = ['controls', 'themes/original', 'themes/highContrast']
      .map(path =>
        readFileSync(requireApp.resolve('kit95/' + path + '.css'), 'utf8')
      )
      .join('\n');
    const html = `<!doctype html><meta charset="utf-8"><style>${css}</style><main id="root">${markup}</main>`;
    const { build } = requireApp('vite');
    const [{ output }] = await build({
      root: react,
      configFile: false,
      logLevel: 'error',
      define: { 'process.env.NODE_ENV': JSON.stringify('development') },
      build: {
        write: false,
        minify: false,
        lib: { entry: client, formats: ['iife'], name: 'Hydration' }
      }
    });
    const script = output.find(
      asset => asset.type === 'chunk' && asset.isEntry
    );
    assert.ok(script, 'Missing hydration script');
    return { html, script: script.code };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

async function checkPage(page, { html, script }) {
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setContent(html);
  const first = page.locator('section[data-kit95-theme="original"]');
  const draft = first.locator('[data-family="text-input"] input');
  await draft.fill('Unsaved draft');
  const notes = first.locator('textarea[name="notes"]');
  const original = 'Notes';
  const edited = 'First line\nSecond line';
  assert.equal(await notes.inputValue(), original);
  await notes.fill(edited);
  await notes.evaluate(field => field.setSelectionRange(2, 7));
  const before = await page.evaluateHandle(fixtures => {
    const root = document.getElementById('root');
    for (const { slug, selector } of fixtures) {
      const copies = root.querySelectorAll('[data-family="' + slug + '"]');
      if (
        copies.length !== 2 ||
        !Array.from(copies).every(copy => copy.querySelector(selector))
      ) {
        throw new Error('Missing SSR markup for ' + slug);
      }
    }
    const nodes = Array.from(root.querySelectorAll('*'));
    const ids = nodes.map(node => node.id).filter(Boolean);
    if (new Set(ids).size !== ids.length)
      throw new Error('Duplicate server IDs');
    return { nodes, ids, active: document.activeElement };
  }, families);
  await page.addScriptTag({ content: script });
  await page.waitForFunction(() => window.committed || window.issues?.length);
  assert.deepEqual(await page.evaluate(() => window.issues), []);
  await page.evaluate(async ({ nodes, ids, active }) => {
    await new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    );
    const after = Array.from(document.querySelectorAll('#root *'));
    if (after.length !== nodes.length)
      throw new Error('Hydration changed the element count');
    const changed = after.find((node, i) => node !== nodes[i]);
    if (changed)
      throw new Error(
        'Replaced server element in ' +
          changed.closest('[data-family]')?.dataset.family
      );
    const actual = after.map(node => node.id).filter(Boolean);
    if (actual.length !== ids.length || actual.some((id, i) => id !== ids[i])) {
      throw new Error('Hydration changed element IDs');
    }
    if (document.activeElement !== active)
      throw new Error('Hydration moved focus');
  }, before);
  assert.equal(await draft.inputValue(), 'Unsaved draft');
  assert.deepEqual(
    await notes.evaluate(field => [
      field.value,
      field.selectionStart,
      field.selectionEnd,
      field.defaultValue,
      new FormData(field.form).get(field.name)
    ]),
    [edited, 2, 7, original, edited]
  );
  await notes.evaluate(field => field.form.reset());
  assert.equal(await notes.inputValue(), original);
  await notes.fill('After hydration');
  assert.equal(await notes.inputValue(), 'After hydration');
  await notes.evaluate(field => field.form.reset());
  assert.equal(await notes.inputValue(), original);

  // Native keyboard input should reach the React handlers after hydration.
  await first.getByRole('tab', { name: 'General' }).press('ArrowRight');
  await first
    .locator('[role="tab"][aria-selected="true"]:focus')
    .filter({ hasText: 'Paper' })
    .waitFor();
  await first.getByRole('treeitem', { name: 'Letter.txt' }).press('ArrowLeft');
  await first.locator('[role="treeitem"][aria-label="Files"]:focus').waitFor();
  await page.evaluate(() => window.root.unmount());
  assert.equal(await page.locator('#root *').count(), 0);
  assert.deepEqual(await page.evaluate(() => window.issues), []);
  assert.deepEqual(errors, []);
}

const fixture = await buildFixture();
const browsers = process.argv.includes('--all-browsers')
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
for (const name of browsers) {
  const options =
    name === 'chromium'
      ? process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : { channel: 'chrome' }
      : {};
  const browser = await engines[name].launch(options);
  try {
    await checkPage(await browser.newPage(), fixture);
    console.log(
      `${name} ${browser.version()} hydrated ${families.length} React families`
    );
  } finally {
    await browser.close();
  }
}
