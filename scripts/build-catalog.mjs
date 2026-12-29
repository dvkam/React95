import { mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

import { build } from 'vite';

import { catalog, example } from './catalog-examples.mjs';
import { runPackageManager } from './portable.mjs';
import { bundleArtwork } from './preview-artwork.mjs';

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

main > h1 {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  margin: 0;
}

app-root {
  display: block;
}

output:not(:empty) {
  display: block;
  margin-top: 16px;
  overflow-wrap: anywhere;
}`;

// Cold gzip bytes for the calendar, its styles and the integration runtime.
// Recheck the module graph if the custom Select menu returns to this preview.
const calendarBudget = {
  html: 14000,
  react: 81500,
  vue: 38500,
  solid: 22500,
  svelte: 26500,
  angular: 43850
};

function compress(source) {
  return {
    gzip: gzipSync(source, { level: 6 }).length,
    br: brotliCompressSync(source, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 6 }
    }).length
  };
}

function html({ slug, name }, script, size, reports) {
  return `<!doctype html>
<html data-component="${slug}" lang="en" data-kit95-theme="original" data-gzip="${size.gzip}" data-br="${size.br}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" href="data:,">
    <title>${name} | Kit95</title>
    <link rel="stylesheet" href="../styles/${slug}.css">
  </head>
  <body>
    <main id="example">
      <h1>${name} example</h1>
      <app-root></app-root>
      ${reports ? '<output></output>' : ''}
    </main>
    <script type="module" src="../js/${script}"></script>
  </body>
</html>`.replaceAll(/>\s+</g, '><');
}

// Ask Angular to compile every example in one build. The generated
// entry list is only an input for the compiler. Vite consumes the compiled
// component paths in the build report, so the browser never runs that list.
function buildAngular(host, root, write) {
  const controls = [...catalog, { slug: 'artwork', name: 'Artwork' }];
  write('Artwork.ts', readFileSync(join(host, 'src/controls.ts'), 'utf8'));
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
  write('index.html', '<!doctype html><html><head></head><body></body></html>');
  write(
    'main.ts',
    controls.map(({ name }) => 'void import("./' + name + '");').join('\n')
  );
  write(
    'tsconfig.json',
    JSON.stringify({
      extends: '../tsconfig.json',
      compilerOptions: { types: [] },
      files: ['main.ts']
    })
  );
  runPackageManager(
    'pnpm',
    ['exec', 'ng', 'build', '--no-progress', '--stats-json'],
    {
      cwd: root,
      stdio: 'inherit'
    }
  );
  const { outputs } = JSON.parse(
    readFileSync(join(root, 'dist/browser-stats.json'), 'utf8')
  );
  const entries = new Map(
    Object.entries(outputs).map(([file, info]) => [
      info.entryPoint,
      join(root, 'dist/browser', file)
    ])
  );
  const input = {};
  for (const { slug, name } of controls) {
    const file = entries.get(name + '.ts');
    if (!file) throw new Error('Missing Angular entry for ' + name);
    input[slug] = file;
  }
  return input;
}

// Each preview loads its own entry without a catalog router or a second app.
export async function buildCatalog(examples, app, assets, react, notices) {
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
  const solid = app === 'solid';
  const vue = app === 'vue';
  const shared = angular || vue || solid || svelte;
  // All generated Svelte examples use runes. Omit the legacy runtime.
  if (svelte)
    write(
      'svelte.config.js',
      'export default { compilerOptions: { runes: true } };'
    );
  const input = {};
  // Firefox exposes even an empty output as a status bar to Orca.
  const reporting = new Set();
  for (const control of catalog) {
    const { file, code, reports } = await example(app, control);
    if (reports) reporting.add(control.slug);
    source(file, code);
    let entry = file;
    if (svelte) {
      entry = control.slug + '.js';
      write(
        entry,
        `import { mount } from 'svelte';
import Example from './${file}';
mount(Example, { target: document.querySelector('app-root') });
`
      );
    }
    input[control.slug] = join(root, entry);
  }
  if (app === 'html') await styles(root, assets);
  const compiled = angular ? buildAngular(host, root, write) : undefined;
  // Angular bundles the runtime before Vite sees these entries.
  if (angular)
    assets.set(
      'ANGULAR-LICENSES.txt',
      readFileSync(join(root, 'dist/3rdpartylicenses.txt'), 'utf8')
    );
  if (vue || svelte || solid)
    input.artwork = join(host, solid ? 'src/controls.tsx' : 'src/controls.ts');
  const result = await build({
    root,
    base: './',
    // Only the packed Vue examples opt out of the Options API.
    define: vue ? { __VUE_OPTIONS_API__: false } : undefined,
    plugins: app === 'react' ? [react.share('./')] : [],
    configFile: svelte || vue || solid ? join(host, 'vite.config.ts') : false,
    logLevel: 'error',
    build: {
      license: notices.license,
      write: false,
      target: 'es2026',
      modulePreload: { polyfill: false },
      rolldownOptions: {
        input: compiled ?? input,
        optimization: solid || svelte ? { inlineConst: true } : undefined,
        preserveEntrySignatures: false,
        output: {
          entryFileNames: '[hash].js',
          chunkFileNames: chunk =>
            shared && chunk.name === 'shared'
              ? app + '-[hash].js'
              : '[hash].js',
          codeSplitting: {
            groups: [
              // The React runtime already has its own file. Share small helpers
              // without pulling Button and other controls into display examples.
              app === 'react'
                ? {
                    name: 'shared',
                    minShareCount: 5,
                    maxModuleSize: 512,
                    includeDependenciesRecursively: false,
                    priority: 1
                  }
                : {
                    name: 'shared',
                    // Nine Angular entries use each of the small ID and
                    // keyboard helpers. Keep both in the shared file.
                    minShareCount: angular ? 9 : 10,
                    priority: 1
                  },
              {
                name: 'fields',
                test: /[/\\]common[/\\](hydration|nativeField)\.js$/,
                includeDependenciesRecursively: false
              },
              // One request can carry both ID generation and key composition.
              // Keep larger modules such as form reset in their own chunks.
              {
                name: 'helpers',
                minShareCount: 8,
                maxModuleSize: 256,
                includeDependenciesRecursively: false
              }
            ]
          }
        }
      }
    }
  });
  const entries = new Map();
  const scripts = new Map();
  if (app === 'react')
    scripts.set('./' + react.entry.fileName, {
      ...compress(react.entry.code),
      imports: []
    });
  const output = notices.collect(result.output);
  const artwork = shared
    ? await bundleArtwork(root, output, write, solid || svelte)
    : undefined;
  for (const item of artwork?.chunks ?? output) {
    if (item.type !== 'chunk')
      throw new Error('Unexpected extra asset ' + item.fileName);
    scripts.set(item.fileName, {
      ...compress(item.code),
      imports: item.imports
    });
    const key = 'catalog/js/' + item.fileName;
    if (assets.has(key) && assets.get(key) !== item.code)
      throw new Error('Different JavaScript files share the name ' + key);
    assets.set(key, item.code);
    if (item.isEntry) entries.set(item.name, item.fileName);
  }
  for (const control of catalog) {
    const script = entries.get(control.slug);
    if (!script)
      throw new Error('Missing ' + app + ' entry for ' + control.name);
    // A module imported along two paths still transfers once. Count the
    // CSS and static imports. The HTML containing these totals is separate.
    const size = compress(
      assets.get('catalog/styles/' + control.slug + '.css')
    );
    const files = new Set([script]);
    for (const file of files) {
      const chunk = scripts.get(file);
      if (!chunk) throw new Error('Missing preview script ' + file);
      size.gzip += chunk.gzip;
      size.br += chunk.br;
      for (const name of chunk.imports) files.add(name);
    }
    if (artwork && !files.has(artwork.runtime.fileName))
      throw new Error(
        app + ' ' + control.name + ' does not share the Artwork runtime'
      );
    if (control.slug === 'date-picker' && size.gzip > calendarBudget[app])
      throw new Error(
        `${app} DatePicker uses ${size.gzip} gzip bytes. Budget is ${calendarBudget[app]}.`
      );
    assets.set(
      prefix + control.slug + '.html',
      html(control, script, size, reporting.has(control.slug))
    );
  }
  return artwork;
}

// Resolve each component's CSS imports once, using the framework-free install.
async function styles(root, assets) {
  const input = {};
  for (const { slug } of [...catalog, { slug: 'date-field' }]) {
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
