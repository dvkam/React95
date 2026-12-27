import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { build } from 'vite';

import {
  extractTarGz,
  linkDirectory,
  removeDir,
  runPackageManager
} from '../../../scripts/portable.mjs';

const example = dirname(import.meta.dirname);
const repo = resolve(example, '../..');

async function bundle(root, archive, name) {
  const modules = join(root, 'node_modules');
  extractTarGz(archive, join(modules, 'kit95'), { strip: 1 });
  for (const file of ['store.css', 'controls.css']) {
    copyFileSync(join(example, file), join(root, file));
  }
  if (name === 'html') {
    for (const file of ['index.html', 'main.js']) {
      copyFileSync(join(example, file), join(root, file));
    }
  } else {
    // Both React builds use the same JSX. Only the imports and theme provider change.
    for (const file of ['index.html', 'store.jsx']) {
      copyFileSync(join(import.meta.dirname, file), join(root, file));
    }
    copyFileSync(
      join(import.meta.dirname, name + '.jsx'),
      join(root, 'controls.jsx')
    );
    const peers = ['react', 'react-dom'];
    if (name === 'root') peers.push('styled-components');
    for (const peer of peers) {
      linkDirectory(join(repo, 'node_modules', peer), join(modules, peer));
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
    for (const name of ['root', 'standalone', 'html']) {
      stores[name] = await bundle(join(work, name), join(work, archive), name);
    }
    for (const [url, data] of stores.html) {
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
