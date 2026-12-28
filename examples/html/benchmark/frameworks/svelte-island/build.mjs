import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { svelte } from '@sveltejs/vite-plugin-svelte';
import { build } from 'vite';

export async function buildSvelteIsland(root) {
  const component = 'Departments.svelte';
  for (const file of [component, 'server.js', 'client.js']) {
    copyFileSync(
      join(import.meta.dirname, file),
      join(root, file === 'client.js' ? 'client.jsx' : file)
    );
  }
  await build({
    root,
    plugins: [svelte({ configFile: false })],
    configFile: false,
    logLevel: 'error',
    build: {
      ssr: 'server.js',
      outDir: 'ssr',
      rolldownOptions: { output: { entryFileNames: 'server.mjs' } }
    }
  });
  const { renderDepartments } = await import(
    pathToFileURL(join(root, 'ssr/server.mjs'))
  );
  const tabs = await renderDepartments();
  return {
    options: { plugins: [svelte({ configFile: false })] },
    markup: '<div data-departments>' + tabs + '</div>'
  };
}
