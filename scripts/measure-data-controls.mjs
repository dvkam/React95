import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

if (!process.argv[2])
  throw new Error('Pass the directory created by verify:package --examples.');
const examples = resolve(process.argv[2]);
const { chromium } = createRequire(
  join(examples, 'examples/html/package.json')
)('playwright-core');
async function sample({ table, tree, size }) {
  const { mountTable } = await import(table);
  const { mountTreeView } = await import(tree);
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
    if (key.endsWith('Update')) (samples[key + 'Call'] ??= []).push(updateTime);
    return result;
  }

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

async function fixture(browser, directory) {
  const { exports: entries } = JSON.parse(
    readFileSync(join(directory, 'package.json'), 'utf8')
  );
  const styles = [
    entries['./themes/*.css'].replace('*', 'original'),
    entries['./table.css'],
    entries['./tree-view.css']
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
  for (const directory of process.argv.slice(2)) {
    const run = await fixture(browser, resolve(directory));
    await run(100);
    runs.push({ directory, run });
  }
  console.log(
    'Chromium',
    browser.version(),
    'median milliseconds including layout (Call ends before the layout read)'
  );
  for (const size of [1000, 5000]) {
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
