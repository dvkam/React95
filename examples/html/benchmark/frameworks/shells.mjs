import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { build } from 'vite';

import { linkDirectory, removeDir } from '../../../../scripts/portable.mjs';
import { frameworks, prepare } from './build.mjs';

// Each client renders one static paragraph into <main>. This measures startup
// code in isolation. Compression means it cannot be subtracted from a bundle.
export async function shells() {
  const temp = mkdtempSync(join(tmpdir(), 'kit95-shells-'));
  const sizes = { html: 0 };
  try {
    for (const name of ['root', ...frameworks]) {
      const root = join(temp, name);
      mkdirSync(join(root, 'node_modules'), { recursive: true });
      copyFileSync(
        join(import.meta.dirname, '../index.html'),
        join(root, 'index.html')
      );
      let options;
      if (name === 'root') {
        for (const peer of ['react', 'react-dom']) {
          linkDirectory(
            join(import.meta.dirname, '../../../../node_modules', peer),
            join(root, 'node_modules', peer)
          );
        }
        writeFileSync(
          join(root, 'client.jsx'),
          `import {createRoot} from 'react-dom/client';
createRoot(document.querySelector('main')).render(<p>Store</p>);`
        );
      } else {
        options = prepare(root, name, true);
        writeFileSync(
          join(root, 'client.jsx'),
          "import {mountStore} from './mount.jsx'; mountStore();"
        );
      }
      const { output } = await build({
        ...options,
        root,
        configFile: false,
        logLevel: 'error',
        build: { write: false }
      });
      sizes[name] = output.reduce(
        (total, file) =>
          file.type === 'chunk' ? total + gzipSync(file.code).length : total,
        0
      );
    }
    return sizes;
  } finally {
    removeDir(temp);
  }
}
