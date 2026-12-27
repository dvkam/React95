import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync } from 'node:fs';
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

async function bundle(root, archive, name) {
  const modules = join(root, 'node_modules');
  extractTarGz(archive, join(modules, 'kit95'), { strip: 1 });
  for (const file of ['store.css', 'controls.css']) {
    copyFileSync(join(example, file), join(root, file));
  }
  let server;
  if (name === 'html') {
    for (const file of ['index.html', 'main.js']) {
      copyFileSync(join(example, file), join(root, file));
    }
  } else {
    copyFileSync(join(benchmark, 'index.html'), join(root, 'index.html'));
    const controls = name === 'root' ? 'root.jsx' : 'standalone.jsx';
    copyFileSync(join(benchmark, controls), join(root, 'controls.jsx'));
    copyFileSync(join(benchmark, 'store.jsx'), join(root, 'store.jsx'));
    const peers = ['react', 'react-dom'];
    if (name === 'root') peers.push('styled-components');
    for (const peer of peers) {
      linkDirectory(join(repo, 'node_modules', peer), join(modules, peer));
    }
    if (name === 'server') {
      server = await buildServer(root);
    } else {
      copyFileSync(join(benchmark, 'client.jsx'), join(root, 'client.jsx'));
    }
  }

  const { output } = await build({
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

export async function buildStores() {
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
    for (const [url, data] of stores.html) {
      if (url !== '/') {
        assert.ok(
          stores.server.get(url)?.equals(data),
          'Different enhancement or asset: ' + url
        );
      }
      if (url.endsWith('.woff2')) {
        assert.ok(stores.root.get(url)?.equals(data), 'Different font: ' + url);
      }
      if (url.endsWith('.css') || url.endsWith('.woff2')) {
        assert.ok(
          stores.standalone.get(url)?.equals(data),
          'Different asset: ' + url
        );
      }
    }
    return stores;
  } finally {
    removeDir(work);
  }
}
