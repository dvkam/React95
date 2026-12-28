import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import solid from '@solidjs/vite-plugin';
import { build } from 'vite';

export async function buildSolidIsland(root) {
  copyFileSync(
    join(import.meta.dirname, 'client.js'),
    join(root, 'client.jsx')
  );
  for (const file of ['Departments.tsx', 'server.js'])
    copyFileSync(join(import.meta.dirname, file), join(root, file));
  await build({
    root,
    plugins: [solid({ ssr: true })],
    configFile: false,
    logLevel: 'error',
    build: {
      ssr: 'server.js',
      outDir: 'ssr',
      rolldownOptions: { output: { entryFileNames: 'server.mjs' } }
    }
  });
  const { markup } = await import(pathToFileURL(join(root, 'ssr/server.mjs')));
  return { options: { plugins: [solid({ ssr: true })] }, markup };
}
