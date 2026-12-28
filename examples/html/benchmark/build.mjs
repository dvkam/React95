import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'vite';

import {
  extractTarGz,
  linkDirectory,
  removeDir,
  runPackageManager
} from '../../../scripts/portable.mjs';

const benchmark = import.meta.dirname;
const example = dirname(benchmark);
const repo = resolve(example, '../..');

async function buildServer(root) {
  copyFileSync(join(benchmark, 'server.jsx'), join(root, 'server.jsx'));
  await build({
    root,
    configFile: false,
    logLevel: 'error',
    build: {
      ssr: 'server.jsx',
      outDir: 'ssr',
      rolldownOptions: { output: { entryFileNames: 'server.mjs' } }
    }
  });
  copyFileSync(join(benchmark, 'enhance.js'), join(root, 'client.jsx'));
  copyFileSync(join(example, 'main.js'), join(root, 'main.js'));
  return import(pathToFileURL(join(root, 'ssr/server.mjs')));
}

function tabIsland(markup) {
  const page = readFileSync(join(example, 'index.html'), 'utf8');
  const body = /<main>[\s\S]*?<\/main>/.exec(page)?.[0];
  const start = body.indexOf('<div class="kit95-tabs"');
  const end = body.search(/<div\s+class="kit95-tab-body"/);
  assert.ok(start > 0 && end > start && markup.includes('tablist'));
  return body.slice(0, start) + markup + body.slice(end);
}

async function bundle(root, archive, name, prepare, island) {
  const modules = join(root, 'node_modules');
  extractTarGz(archive, join(modules, 'kit95'), { strip: 1 });
  for (const file of ['store.css', 'controls.css', 'order.js']) {
    copyFileSync(join(example, file), join(root, file));
  }
  const template = name === 'html' ? example : benchmark;
  copyFileSync(join(template, 'index.html'), join(root, 'index.html'));
  let server;
  let options;
  let markup;
  if (name === 'html') {
    copyFileSync(join(example, 'main.js'), join(root, 'main.js'));
  } else if (island) {
    ({ options, markup } = await island(root, name));
  } else if (prepare) {
    options = prepare(root, name);
  } else {
    const controls = name === 'root' ? 'root.jsx' : 'standalone.jsx';
    copyFileSync(join(benchmark, controls), join(root, 'controls.jsx'));
    copyFileSync(join(benchmark, 'store.jsx'), join(root, 'store.jsx'));
    for (const peer of ['react', 'react-dom']) {
      linkDirectory(join(repo, 'node_modules', peer), join(modules, peer));
    }
    if (name === 'server' || name === 'island') {
      server = await buildServer(root);
      if (name === 'island') {
        mkdirSync(join(root, 'frameworks'));
        copyFileSync(
          join(benchmark, 'frameworks/departments.js'),
          join(root, 'frameworks/departments.js')
        );
        copyFileSync(join(example, 'order.js'), join(root, '../order.js'));
        copyFileSync(join(benchmark, 'island.jsx'), join(root, 'client.jsx'));
      }
    } else if (name === 'fixed') {
      copyFileSync(join(benchmark, 'fixed-tabs.js'), join(root, 'client.jsx'));
    } else {
      copyFileSync(join(benchmark, 'client.jsx'), join(root, 'client.jsx'));
    }
  }

  const { output } = await build({
    ...options,
    root,
    configFile: false,
    logLevel: 'error',
    build: { write: false }
  });
  const files = new Map();
  for (const asset of output) {
    const data = asset.type === 'chunk' ? asset.code : asset.source;
    const url = asset.fileName === 'index.html' ? '/' : '/' + asset.fileName;
    files.set(url, Buffer.from(data));
  }
  if (markup) {
    const html = files.get('/').toString('utf8');
    assert.ok(html.includes('<main></main>'));
    files.set(
      '/',
      Buffer.from(html.replace('<main></main>', () => tabIsland(markup)))
    );
  }
  if (server) {
    // Serve new React markup on each request. Only the client assets are static.
    const html = files.get('/').toString('utf8');
    assert.ok(html.includes('<main></main>'));
    files.set('/', () =>
      html.replace('<main></main>', () => `<main>${server.render()}</main>`)
    );
  }
  return files;
}

export async function buildStores(
  includeFrameworks = false,
  progressive = false
) {
  const work = mkdtempSync(join(tmpdir(), 'kit95-store-'));
  try {
    runPackageManager('pnpm', ['pack', '--pack-destination', work], {
      cwd: repo
    });
    const archive = readdirSync(work).find(file => file.endsWith('.tgz'));
    assert.ok(archive, 'pnpm pack did not produce an archive');
    const stores = {};
    for (const name of ['root', 'standalone', 'server', 'html']) {
      stores[name] = await bundle(join(work, name), join(work, archive), name);
    }
    if (progressive) {
      for (const name of ['island', 'fixed']) {
        stores[name] = await bundle(
          join(work, name),
          join(work, archive),
          name
        );
      }
    }
    if (includeFrameworks) {
      const { frameworks, prepare, prepareIsland } =
        await import('./frameworks/build.mjs');
      for (const name of frameworks) {
        stores[name] = await bundle(
          join(work, name),
          join(work, archive),
          name,
          prepare
        );
        if (progressive) {
          const key = name + '-island';
          stores[key] = await bundle(
            join(work, key),
            join(work, archive),
            name,
            undefined,
            prepareIsland
          );
        }
      }
    }
    for (const [name, files] of Object.entries(stores)) {
      for (const [url, data] of stores.html) {
        const shared =
          url.endsWith('.woff2') ||
          url.endsWith('.css') ||
          (name === 'server' && url.endsWith('.js'));
        if (shared)
          assert.ok(
            files.get(url)?.equals(data),
            name + ' has different asset: ' + url
          );
      }
    }
    return stores;
  } finally {
    removeDir(work);
  }
}
