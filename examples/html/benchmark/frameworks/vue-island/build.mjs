import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { build } from 'vite';

export async function buildVueIsland(root) {
  const component = 'Departments.vue';
  for (const file of [component, 'server.js', 'client.js']) {
    copyFileSync(
      join(import.meta.dirname, file),
      join(root, file === 'client.js' ? 'client.jsx' : file)
    );
  }
  await build({
    root,
    plugins: [vue()],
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
    options: { plugins: [vue()] },
    markup: '<div data-departments>' + tabs + '</div>'
  };
}
