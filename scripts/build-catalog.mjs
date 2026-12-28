import {
  mkdtempDisposableSync,
  readFileSync,
  readdirSync,
  writeFileSync
} from 'node:fs';
import { join, sep } from 'node:path';

import { build } from 'vite';

import { catalog, example } from './catalog-examples.mjs';
import { runPackageManager } from './portable.mjs';

const css = `body {
  margin: 0;
  background: var(--kit95-material);
  color: var(--kit95-material-text);
  font: 14px/1.5 system-ui, sans-serif;
}

main {
  max-width: 34rem;
  margin: auto;
  padding: clamp(6px, 3vw, 18px);
}

app-root {
  display: block;
}

output:not(:empty) {
  display: block;
  margin-top: 16px;
  overflow-wrap: anywhere;
}`;

function html(angular) {
  return `<!doctype html>
<html lang="en" data-kit95-theme="original">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" href="data:,">
    <title>Kit95 component</title>
  </head>
  <body>
    <main>
      <app-root></app-root>
      <output></output>
    </main>
    ${angular ? '' : '<script type="module" src="./main.js"></script>'}
  </body>
</html>`;
}

function buildAngular(host, root, write) {
  const config = JSON.parse(readFileSync(join(host, 'angular.json'), 'utf8'));
  const project = Object.values(config.projects)[0];
  project.sourceRoot = '.';
  const task = project.architect.build;
  task.options = {
    browser: 'main.ts',
    index: 'index.html',
    outputPath: 'dist',
    tsConfig: 'tsconfig.json'
  };
  task.configurations.production.optimization = {
    styles: { inlineCritical: false }
  };
  write('angular.json', JSON.stringify(config));
  write(
    'tsconfig.json',
    JSON.stringify({
      extends: '../tsconfig.json',
      compilerOptions: { types: [] },
      files: ['main.ts']
    })
  );
  runPackageManager('pnpm', ['exec', 'ng', 'build', '--no-progress'], {
    cwd: root,
    stdio: 'inherit'
  });
  return join(root, 'dist/browser');
}

// Compile one application per adapter. Only its selected component is loaded.
export async function buildCatalog(examples, app, assets) {
  const host = join(examples, app);
  using scratch = mkdtempDisposableSync(join(host, 'catalog-'));
  const root = scratch.path;
  const prefix = 'catalog/' + app + '/';
  const write = (name, body) => writeFileSync(join(root, name), body);
  const source = (file, code) => {
    write(file, code);
    assets.set(prefix + 'source/' + file + '.txt', code);
  };
  const angular = app === 'angular';
  const svelte = app === 'svelte';
  const imports = [];
  for (const control of catalog) {
    const { file, code } = await example(app, control);
    source(file, code);
    const path = './' + (angular ? control.name : file);
    imports.push(`  ['${control.slug}', () => import('${path}')]`);
  }
  write('index.html', html(angular));
  if (app === 'html') await styles(root, assets);
  const start = svelte ? "import { mount } from 'svelte';\n" : '';
  const execute = svelte
    ? `void load().then(({default: Example}) => {
  mount(Example, { target: document.querySelector('app-root') });
});`
    : 'void load();';
  const type = angular ? '<string, () => Promise<unknown>>' : '';
  write(
    angular ? 'main.ts' : 'main.js',
    `${start}const examples = new Map${type}([
${imports.join(',\n')}
]);

const load = examples.get(document.documentElement.dataset['component'] ?? '');
if (!load) throw new Error('Unknown component');
${execute}
`
  );
  let output;
  if (angular) output = buildAngular(host, root, write);
  else {
    await build({
      root,
      base: './',
      configFile: svelte ? join(host, 'vite.config.ts') : false,
      logLevel: 'error',
      build: { target: 'es2026', modulePreload: { polyfill: false } }
    });
    output = join(root, 'dist');
  }
  const compiled = readFileSync(join(output, 'index.html'), 'utf8');
  for (const { slug, name } of catalog) {
    const page = compiled
      .replace('<html ', '<html data-component="' + slug + '" ')
      .replace(
        '<title>Kit95 component</title>',
        '<title>' +
          name +
          ' | Kit95</title><link rel="stylesheet" href="../styles/' +
          slug +
          '.css">'
      );
    assets.set(prefix + slug + '.html', page);
  }
  for (const name of readdirSync(output, { recursive: true })) {
    if (/\.(css|js)$/.test(name))
      assets.set(
        prefix + name.split(sep).join('/'),
        readFileSync(join(output, name))
      );
  }
}

// Resolve each component's CSS imports once, using the framework-free install.
async function styles(root, assets) {
  const input = {};
  for (const { slug } of catalog) {
    const file = join(root, slug + '.css');
    const text =
      "@import 'kit95/themes/original.css';\n@import 'kit95/" +
      slug +
      ".css';\n\n" +
      css;
    writeFileSync(file, text);
    assets.set('catalog/styles/' + slug + '.css.txt', text);
    input[slug] = file;
  }
  const result = await build({
    root,
    configFile: false,
    logLevel: 'error',
    build: {
      target: 'es2026',
      write: false,
      rolldownOptions: { input, output: { assetFileNames: '[name][extname]' } }
    }
  });
  for (const item of result.output)
    assets.set('catalog/styles/' + item.fileName, item.source);
  for (const { slug } of catalog)
    if (!assets.has('catalog/styles/' + slug + '.css'))
      throw new Error('Missing styles for ' + slug);
}
