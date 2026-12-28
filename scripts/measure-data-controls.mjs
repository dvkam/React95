import assert from 'node:assert/strict';
import {
  mkdtempDisposableSync,
  readFileSync,
  readdirSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

const args = process.argv.slice(2);
const modes = args.filter(arg => arg.startsWith('--'));
const [mode] = modes;
if (
  modes.length > 1 ||
  (mode && !['--tokens', '--selects', '--transfers'].includes(mode))
)
  throw new Error('Choose --tokens, --selects or --transfers');
const directories = args.filter(arg => !arg.startsWith('--'));
if (!directories.length)
  throw new Error('Pass the directory created by verify:package --examples.');
const examples = resolve(directories[0]);
const { chromium } = createRequire(
  join(examples, 'examples/html/package.json')
)('playwright-core');
async function sample({ table, tree, select, queue, size }) {
  const host = document.querySelector('main');
  const middle = Math.floor(size / 2);
  const samples = {};
  // Charge layout to the operation that dirtied it. Skip data generation and
  // assertions, and check the same focus target after every update.
  function time(key, operation) {
    const start = performance.now();
    const result = operation();
    const updateTime = performance.now() - start;
    if (!host.offsetHeight) throw new Error('Missing layout');
    (samples[key] ??= []).push(performance.now() - start);
    if (key.endsWith('Update') || (queue && key.endsWith('Mount')))
      (samples[key + 'Call'] ??= []).push(updateTime);
    return result;
  }

  function countMutations(key, operation) {
    const observer = new MutationObserver(() => {});
    observer.observe(host, {
      attributes: true,
      subtree: true,
      childList: true,
      characterData: true
    });
    operation();
    samples[key] = [observer.takeRecords().length];
    observer.disconnect();
  }

  if (queue) {
    const { mountTransferQueue } = await import(queue);
    for (const [renderer, mount] of [
      ['dom', mountTransferQueue],
      ['react', window.mountReactQueue]
    ]) {
      let items = Array.from({ length: size }, (_, i) => ({
        id: String(i),
        name: 'File ' + i,
        attemptId: 1,
        phase: 'sending',
        sent: 50,
        total: 100
      }));
      const received = [];
      function makeHandler() {
        const handle = (id, action) => {
          if (id === String(middle) && action === 'cancel')
            received.push(handle);
        };
        return handle;
      }
      let onAction = makeHandler();
      const control = time(renderer + 'Mount', () =>
        mount(host, { items, onAction })
      );
      const row = host.querySelectorAll('li')[middle];
      const button = row.querySelector('[data-action="cancel"]');
      button.focus({ preventScroll: true });
      const progress = row.querySelector('progress');
      const update = () => control.update({ items, onAction });
      for (const snapshot of ['Fresh', 'Shared', 'FreshInline']) {
        const key = renderer + snapshot;
        function advance() {
          if (snapshot === 'FreshInline') onAction = makeHandler();
          items =
            snapshot !== 'Shared'
              ? items.map(item => ({ ...item }))
              : items.slice();
          const file = items[middle];
          items[middle] = { ...file, sent: file.sent + 1 };
        }
        for (let i = 0; i < 6; i++) {
          advance();
          time(key + 'Update', update);
          if (
            button !== document.activeElement ||
            progress.value !== items[middle].sent
          )
            throw new Error(
              'Queue lost the focused action or failed to advance progress'
            );
        }
        advance();
        countMutations(key + 'Mutations', update);
        button.click();
        if (received.pop() !== onAction || received.length)
          throw new Error('Cancel missed the current file or callback');
      }
      control.destroy();
      await new Promise(requestAnimationFrame);
    }
    return samples;
  }

  if (select) {
    const { mountSelect, mountSelectNative } = await import(select);
    for (const [kind, mount] of [
      ['native', mountSelectNative],
      ['custom', mountSelect]
    ]) {
      const options = Array.from({ length: size }, (_, i) => ({
        value: String(i),
        label: 'Place ' + i
      }));
      const props = {
        options,
        defaultValue: String(middle),
        ariaLabel: 'Location',
        // Explicit tabindex lets older builds retain focus for comparison.
        ...(kind === 'custom' && { role: 'combobox', open: true, tabIndex: 0 })
      };
      const control = time(kind + 'Mount', () => mount(host, props));
      const field = host.querySelector('select,[role=combobox]');
      const row = host.querySelectorAll('option,[role=option]')[middle];
      field.focus();
      function rename(index) {
        options[middle] = { value: String(middle), label: 'Updated ' + index };
      }
      for (let i = 0; i < 6; i++) {
        rename(i);
        time(kind + 'Update', () => control.update(props));
        if (
          row.textContent !== options[middle].label ||
          document.activeElement !== field ||
          (kind === 'native'
            ? field.selectedOptions[0] !== row
            : field.getAttribute('aria-activedescendant') !== row.id)
        )
          throw new Error(
            kind + ' select lost the active choice, label or focus'
          );
      }
      rename(6);
      countMutations(kind + 'Mutations', () => control.update(props));
      control.destroy();
      await new Promise(requestAnimationFrame);
    }
    return samples;
  }

  const { mountTable } = await import(table);
  const { mountTreeView } = await import(tree);
  const input = document.createElement('input');
  input.value = 'Draft';
  const columns = ['id', 'name', 'owner', 'size', 'status'].map(key => ({
    key,
    label: key
  }));
  const rows = Array.from({ length: size }, (_, id) => ({
    id,
    name: 'Report ' + id,
    owner: id === middle ? input : 'Sam',
    size: id * 4,
    status: 'Open'
  }));
  const grid = time('tableMount', () => mountTable(host, { columns, rows }));
  input.focus({ preventScroll: true });
  input.setSelectionRange(1, 3);
  const cell = input.closest('tr').lastElementChild;
  for (let i = 0; i < 10; i++) {
    const status = i % 2 ? 'Open' : 'Done';
    rows[middle] = { ...rows[middle], status };
    time('tableUpdate', () => grid.update({ columns, rows }));
    if (
      cell.textContent !== status ||
      document.activeElement !== input ||
      input.selectionStart !== 1 ||
      input.selectionEnd !== 3
    )
      throw new Error('Table lost a change, focus or the selection');
  }
  grid.destroy();
  await new Promise(requestAnimationFrame);

  const items = Array.from({ length: size }, (_, id) => ({
    id,
    label: 'Report ' + id
  }));
  const view = time('treeMount', () => mountTreeView(host, { tree: items }));
  const nodes = host.querySelectorAll('[role=treeitem]');
  const focused = nodes[middle];
  focused.focus({ preventScroll: true });
  focused.scrollIntoView({ block: 'center' });
  for (let i = 0; i < 10; i++) {
    const label = 'Revision ' + i;
    items[middle] = { id: middle, label };
    time('treeUpdate', () => view.update({ tree: items }));
    if (
      focused.getAttribute('aria-label') !== label ||
      document.activeElement !== focused
    )
      throw new Error('Tree lost a change or focus');
    for (const key of ['ArrowDown', 'ArrowUp']) {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true
      });
      time('treeArrow', () => document.activeElement.dispatchEvent(event));
      if (
        document.activeElement !== nodes[middle + Number(key === 'ArrowDown')]
      )
        throw new Error('Tree arrow did not move focus');
    }
  }
  view.destroy();
  return samples;
}

async function tokenSample({ token, size }) {
  const { mountTokenField } = await import(token);
  const host = document.querySelector('main');
  const suggestions = Array.from({ length: size }, (_, i) => ({
    id: String(i),
    name: 'Reviewer ' + i,
    email: i + '@example.org',
    team: 'Design'
  }));
  const options = {
    query: 'Rev',
    suggestions,
    value: [],
    onChange() {},
    onQueryChange() {}
  };
  const control = mountTokenField(host, options);
  const input = host.querySelector('input');
  input.focus();
  const first = host.querySelector('[role=option]');
  const checkActive = index => {
    const row = index === 0 ? first : first.nextElementSibling;
    if (
      document.activeElement !== input ||
      input.getAttribute('aria-activedescendant') !== row.id ||
      row.getAttribute('aria-selected') !== 'true'
    )
      throw new Error('Suggestion focus or selection changed');
  };
  function arrow(key) {
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    );
    if (!host.offsetHeight) throw new Error('Missing layout');
  }
  arrow('ArrowDown');
  const tokenArrow = [];
  const tokenUpdate = [];
  for (let i = 0; i < 10; i++) {
    for (const key of ['ArrowDown', 'ArrowUp']) {
      const start = performance.now();
      arrow(key);
      tokenArrow.push(performance.now() - start);
      checkActive(key === 'ArrowDown' ? 1 : 0);
    }
    const label = 'Review ' + i;
    suggestions[0].name = label;
    const start = performance.now();
    control.update(options);
    if (!host.offsetHeight) throw new Error('Missing layout');
    tokenUpdate.push(performance.now() - start);
    if (!first.textContent.includes(label))
      throw new Error('Updated suggestion missing');
    checkActive(0);
  }
  // Count DOM writes separately so observation never affects the timed edits.
  const observer = new MutationObserver(() => {});
  observer.observe(host, {
    attributes: true,
    childList: true,
    subtree: true,
    characterData: true
  });
  arrow('ArrowDown');
  const mutations = [observer.takeRecords().length];
  observer.disconnect();
  checkActive(1);
  control.destroy();
  return { tokenArrow, tokenUpdate, mutations };
}

// Bundle each renderer against the same production React installation. Force a
// synchronous commit so update timings include DOM work in both renderers.
async function installReactQueue(page, path) {
  const app = join(examples, 'examples/react');
  const { build } = createRequire(join(app, 'package.json'))('vite');
  using scratch = mkdtempDisposableSync(join(app, 'queue-'));
  const entry = join(scratch.path, 'main.js');
  writeFileSync(
    entry,
    `
    import { createElement } from 'react';
    import { createRoot } from 'react-dom/client';
    import { flushSync } from 'react-dom';
    import { TransferQueue } from ${JSON.stringify(path)};
    window.mountReactQueue = (host, props) => {
      const root = createRoot(host);
      const update = options => flushSync(() =>
        root.render(createElement(TransferQueue, options))
      );
      update(props);
      return { update, destroy() { root.unmount(); } };
    };
  `
  );
  const [{ output }] = await build({
    root: scratch.path,
    configFile: false,
    logLevel: 'error',
    resolve: { dedupe: ['react', 'react-dom'] },
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
      write: false,
      target: 'es2026',
      lib: { entry, formats: ['iife'], name: 'Queue' }
    }
  });
  await page.addScriptTag({
    content: output.find(chunk => chunk.isEntry).code
  });
}

async function fixture(browser, directory) {
  const { exports: entries } = JSON.parse(
    readFileSync(join(directory, 'package.json'), 'utf8')
  );
  const controls = {
    '--tokens': 'token-field',
    '--selects': 'select',
    '--transfers': 'transfer-queue'
  };
  const styles = [
    entries['./themes/*.css'].replace('*', 'original'),
    ...(mode
      ? [entries['./' + controls[mode] + '.css']]
      : [entries['./table.css'], entries['./tree-view.css']])
  ];
  const assets = new Map();
  for (const path of readdirSync(join(directory, 'dist'), {
    recursive: true
  })) {
    if (/\.(css|js)$/.test(path))
      assets.set(
        '/dist/' + path.split(sep).join('/'),
        join(directory, 'dist', path)
      );
  }

  const page = await browser.newPage();
  const origin = 'https://kit95.test';
  const html = `<!doctype html><meta charset="utf-8">
  ${styles.map(path => `<link rel="stylesheet" href="${path}">`).join('\n')}
  <main data-kit95-theme="original"></main>`;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/')
      return route.fulfill({ contentType: 'text/html', body: html });
    const path = assets.get(url.pathname);
    return path ? route.fulfill({ path }) : route.abort();
  });
  await page.goto(origin);
  if (mode === '--transfers')
    await installReactQueue(
      page,
      resolve(directory, entries['./transfer-queue/react'].import)
    );
  assert.equal(
    await page.evaluate(
      () =>
        Array.from(document.styleSheets).filter(sheet => sheet.cssRules.length)
          .length
    ),
    styles.length
  );
  return async size => {
    await page.bringToFront();
    if (mode === '--tokens')
      return page.evaluate(tokenSample, {
        token: entries['./token-field/dom'].import,
        size
      });
    if (mode === '--transfers')
      return page.evaluate(sample, {
        queue: entries['./transfer-queue/dom'].import,
        size
      });
    if (mode === '--selects')
      return page.evaluate(sample, {
        select: entries['./select/dom'].import,
        size
      });
    return page.evaluate(sample, {
      table: entries['./table/dom'].import,
      tree: entries['./tree-view/dom'].import,
      size
    });
  };
}

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
);
try {
  const runs = [];
  for (const directory of directories) {
    const run = await fixture(browser, resolve(directory));
    await run(100);
    runs.push({ directory, run });
  }
  console.log(
    'Chromium',
    browser.version(),
    mode === '--tokens'
      ? 'median milliseconds including layout, mutations per arrow measured separately'
      : 'median milliseconds including layout (Call ends before the layout read)'
  );
  const small = mode === '--tokens' || mode === '--transfers';
  for (const size of small ? [100, 1000] : [1000, 5000]) {
    const records = runs.map(run => ({ ...run, results: {} }));
    // Alternate which build runs first to distribute warmup and machine load.
    for (let pass = 0; pass < 8; pass++) {
      for (const { run, results } of records) {
        const samples = await run(size);
        for (const [key, values] of Object.entries(samples))
          (results[key] ??= []).push(...values);
      }
      records.reverse();
    }
    for (const { directory, results } of records) {
      const medians = { directory, size };
      for (const [key, values] of Object.entries(results)) {
        values.sort((a, b) => a - b);
        const middle = Math.floor(values.length / 2);
        medians[key] = Number(
          ((values[middle - 1] + values[middle]) / 2).toFixed(2)
        );
      }
      console.log(JSON.stringify(medians));
    }
  }
} finally {
  await browser.close();
}
