import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  renameSync,
  writeFileSync
} from 'node:fs';
import { join, resolve } from 'node:path';

import { build } from 'vite';

import { packCss } from '../apps/explorer/comparison.mjs';
import { windowDemo } from '../apps/explorer/window.mjs';
import {
  checkChunk,
  kitNames,
  unpackKit
} from '../internal/contracts/packed.mjs';
import { browserLicenses } from './browser-licenses.mjs';
import { catalog, example } from './catalog-examples.mjs';
import { execNodeCli, removeDir } from './portable.mjs';
import { angularConfig } from './preview-angular.mjs';

const [directory, ...archives] = process.argv.slice(2);
assert.ok(
  directory && archives.length === 3,
  'Pass the packed example directory, then the three additional tarballs.'
);
const examples = resolve(directory, 'examples');
const appRoot = join(import.meta.dirname, '../apps/explorer');
const parent = join(import.meta.dirname, '../playground-dist');
mkdirSync(parent, { recursive: true });
using temporary = mkdtempDisposableSync(join(parent, '.explorer-'));
const out = join(temporary.path, 'kits');
mkdirSync(out);
const save = (file, data) => writeFileSync(join(out, file), data);
const apps = ['html', 'react', 'vue', 'solid', 'svelte', 'angular'];
const kits = ['kit95', 'kit2000', 'kitxp', 'kitvista'];
const versions = {};
const read = file => readFileSync(join(appRoot, file), 'utf8');

function preview({ slug, name }, kit, app, entry, reports, inline = false) {
  const title = name + ' | ' + kitNames[kit] + ' | ' + app;
  const start = `<!doctype html>
<html lang="en" data-${kit}-theme="original" data-family="${slug}" data-kit="${kit}" data-app="${app}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<link rel="icon" href="data:,">`;
  const content = `</head>
<body style="--paper:var(--${kit}-material);--ink:var(--${kit}-material-text);--face:var(--${kit}-font-family, Arial, sans-serif)">
<main id="example"><h1>${name} example</h1><app-root></app-root>${reports ? '<output></output>' : ''}</main>`;
  if (inline) return { start, content };
  return `${start}
<link rel="stylesheet" href="../styles/${kit}-original.css" id="theme">
<script>
if(location.hash==='#contrast'||location.hash==='#example-contrast'){
  document.documentElement.setAttribute('data-${kit}-theme','highContrast');
  document.getElementById('theme').href='../styles/${kit}-highContrast.css';
}
</script>
<link rel="stylesheet" href="../styles/${kit}-${slug}.css">
<link rel="stylesheet" href="../preview.css">
${content}
<script>
if(location.hash==='#example-contrast')document.querySelector('main').id='example-contrast';
if(window===window.top)import('../standalone.js');
</script>
<script type="module" src="./${entry}"></script>
</body></html>`;
}

function checkImports(chunks, entry, kit, app) {
  const files = new Set([entry]);
  for (const file of files) {
    const chunk = chunks.get(file);
    assert.ok(chunk, file);
    checkChunk(chunk, kit, app);
    for (const dep of [...chunk.imports, ...chunk.dynamicImports])
      files.add(dep);
  }
}

// Resolve CSS from public package paths. The four themes load independently
// of the example scripts, so switching frameworks reuses the same sheets.
async function styles(root) {
  const input = {};
  for (const kit of kits) {
    const styles = [
      ...catalog.map(({ slug }) => slug),
      'original',
      'highContrast'
    ];
    for (const name of styles) {
      const key = kit + '-' + name;
      const paths =
        name === 'window'
          ? ['window', 'button', 'number-input', 'select']
          : ['original', 'highContrast'].includes(name)
            ? ['themes/' + name]
            : [name];
      input[key] = join(root, key + '.css');
      writeFileSync(
        input[key],
        paths.map(path => "@import '" + kit + '/' + path + ".css';").join('\n')
      );
    }
  }
  const { output } = await build({
    root,
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      target: 'es2026',
      rolldownOptions: {
        input,
        output: { assetFileNames: '[name][extname]' }
      }
    }
  });
  const sheets = new Map(
    output
      .filter(item => item.type === 'asset')
      .map(item => [item.fileName, item.source])
  );
  mkdirSync(join(out, 'styles'));
  for (const key of Object.keys(input)) {
    const sheet = sheets.get(key + '.css');
    assert.ok(sheet, key);
    save('styles/' + key + '.css', sheet);
  }
}

// Keep each framework runtime cached across examples. Vite compiles the
// framework once. A second pass joins the small kit-specific chunks for
// each family, leaving the shared runtime as an external module.
async function bundleFamilies(root, chunks) {
  const dir = join(root, 'compiled');
  mkdirSync(dir);
  const input = {};
  const output = [];
  const runtime = new Set();
  for (const chunk of chunks.values()) {
    if (
      chunk.name === 'runtime' ||
      Object.keys(chunk.modules).every(module =>
        module.startsWith('\0rolldown/')
      )
    ) {
      runtime.add('./' + chunk.fileName);
      output.push(chunk);
    } else {
      const path = join(dir, chunk.fileName);
      writeFileSync(path, chunk.code);
      if (chunk.isEntry) input[chunk.name] = path;
    }
  }
  for (const { slug } of catalog) {
    const entries = Object.fromEntries(
      kits.map(kit => {
        const key = kit + '-' + slug;
        return [key, input[key]];
      })
    );
    const result = await build({
      root: dir,
      base: './',
      configFile: false,
      logLevel: 'error',
      build: {
        write: false,
        target: 'es2026',
        modulePreload: { polyfill: false },
        rolldownOptions: {
          input: entries,
          external: id => runtime.has(id),
          preserveEntrySignatures: false,
          output: { entryFileNames: '[hash].js', chunkFileNames: '[hash].js' }
        }
      }
    });
    output.push(...result.output);
  }
  return output;
}

// gzip looks back 32 KiB. Place matching portions of all four kits next
// to one another even when one script or sheet exceeds that distance.
function blocks(files) {
  const size = 16384;
  const rows = [];
  for (const name of kits) {
    const text = files[name];
    for (let i = 0; i < text.length; i += size) {
      const row = (rows[i / size] ??= {});
      row[name] = text.slice(i, i + size);
    }
  }
  return rows;
}

const notices = browserLicenses();

async function compile(app) {
  const host = join(examples, app);
  using stage = mkdtempDisposableSync(join(host, 'explorer-'));
  const root = stage.path;
  const installed = [
    'kit95',
    ...archives.map(archive => unpackKit(root, archive))
  ];
  assert.deepEqual(new Set(installed), new Set(kits));
  for (const kit of installed) {
    const dir = kit === 'kit95' ? host : root;
    const { version } = JSON.parse(
      readFileSync(join(dir, 'node_modules', kit, 'package.json'), 'utf8')
    );
    assert.match(version, /^[0-9A-Za-z.+-]+$/);
    if (app === 'html') versions[kit] = version;
    else assert.equal(version, versions[kit], app + ' ' + kit);
  }
  if (app === 'html') await styles(root);
  const input = {};
  const list = new Map();
  const svelte = app === 'svelte';
  const write = (file, body) => writeFileSync(join(root, file), body);
  if (svelte)
    write(
      'svelte.config.js',
      'export default { compilerOptions: { runes: true } };'
    );
  mkdirSync(join(out, app));
  for (const control of catalog) {
    const sample =
      control.slug === 'window'
        ? await windowDemo(app)
        : await example(app, control);
    for (const kit of kits) {
      const key = kit + '-' + control.slug;
      const file = kit + sample.file;
      const code = sample.code
        .replaceAll('kit95/', kit + '/')
        .replaceAll('kit95-', kit + '-');
      write(file, code);
      save(app + '/' + key + '.txt', code);
      list.set(key, { control, kit, reports: sample.reports });
      if (svelte) {
        write(
          key + '.js',
          `import { mount } from 'svelte';
import Example from './${file}';
mount(Example, {target:document.querySelector('app-root')});`
        );
      }
      input[key] = join(root, svelte ? key + '.js' : file);
    }
  }
  if (app === 'angular') {
    execNodeCli(
      join(host, 'node_modules/typescript/bin/tsc'),
      [
        '--ignoreConfig',
        '--strict',
        '--noEmit',
        '--module',
        'preserve',
        '--target',
        'esnext',
        ...Object.values(input)
      ],
      { cwd: root, stdio: 'inherit' }
    );
  }
  // Plain HTML has no runtime to share. Bundle its four previews together
  // per family so tiny helpers don't each cost a request.
  const groups =
    app === 'html'
      ? catalog.map(({ slug }) =>
          Object.fromEntries(
            kits.map(kit => {
              const key = kit + '-' + slug;
              return [key, input[key]];
            })
          )
        )
      : [input];
  const output = [];
  for (const entries of groups) {
    const result = await build({
      root,
      base: './',
      logLevel: 'error',
      configFile: ['solid', 'svelte', 'vue'].includes(app)
        ? join(host, 'vite.config.ts')
        : false,
      define: app === 'vue' ? { __VUE_OPTIONS_API__: false } : undefined,
      ...(app === 'angular' ? angularConfig(root) : {}),
      build: {
        license: notices.license,
        target: 'es2026',
        write: false,
        modulePreload: { polyfill: false },
        rolldownOptions: {
          input: entries,
          preserveEntrySignatures: false,
          output: {
            entryFileNames: '[hash].js',
            chunkFileNames: chunk =>
              chunk.name === 'runtime' ? 'runtime-[hash].js' : '[hash].js',
            codeSplitting:
              app === 'html'
                ? undefined
                : {
                    groups: [
                      {
                        name: 'runtime',
                        test: id =>
                          id.includes('/node_modules/') &&
                          !kits.some(kit =>
                            id.includes('/node_modules/' + kit + '/')
                          ),
                        includeDependenciesRecursively: true
                      }
                    ]
                  }
          }
        }
      }
    });

    output.push(...notices.collect(result.output));
  }
  const chunks = new Map();
  for (const chunk of output) {
    assert.equal(chunk.type, 'chunk', chunk.fileName);
    chunks.set(chunk.fileName, chunk);
  }
  for (const chunk of chunks.values()) {
    if (chunk.isEntry)
      checkImports(chunks, chunk.fileName, list.get(chunk.name).kit, app);
  }
  // The comparison requests four examples at once. Group scripts before
  // styles so gzip can reuse similar text while it is still in its window.
  // Single-kit links keep their own documents and never fetch the group.
  const comparisons = new Map();
  const bundles = app === 'html' ? output : await bundleFamilies(root, chunks);
  for (const chunk of bundles) {
    assert.equal(chunk.type, 'chunk');
    save(app + '/' + chunk.fileName, chunk.code);
    if (!chunk.isEntry) continue;
    const { kit, control, reports } = list.get(chunk.name);

    save(
      app + '/' + chunk.name + '.html',
      preview(control, kit, app, chunk.fileName, reports)
    );
    assert.equal(chunk.dynamicImports.length, 0);
    for (const path of chunk.imports)
      assert.ok(chunks.has(path.replace(/^\.\//, '')), path);
    assert.doesNotMatch(chunk.code, /<\/script/i);
    const { slug } = control;
    if (!comparisons.has(slug))
      comparisons.set(slug, { js: {}, css: {}, markup: {} });
    const data = comparisons.get(slug);
    data.js[kit] = chunk.code;
    const sheet = readFileSync(
      join(out, 'styles', chunk.name + '.css'),
      'utf8'
    );
    assert.doesNotMatch(sheet, /<\/style/i);
    data.css[kit] = packCss(sheet, kit);
    data.markup[kit] = preview(
      control,
      kit,
      app,
      chunk.fileName,
      reports,
      true
    );
    list.delete(chunk.name);
  }
  for (const [slug, { js, css, markup }] of comparisons) {
    save(
      app + '/' + slug + '.json',
      JSON.stringify({ js: blocks(js), css: blocks(css), markup })
    );
  }
  assert.deepEqual([...list.keys()], []);
  console.log(app, kits.length * catalog.length, 'examples');
}

for (const app of apps) await compile(app);
save('LICENSES.txt', notices.render());
// The workbench and Explorer read the same accessibility preferences.
// Build the small site scripts separately from the six framework examples.
const { output: site } = await build({
  root: appRoot,
  base: './',
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2026',
    modulePreload: false,
    rolldownOptions: {
      input: {
        app: join(appRoot, 'app.js'),
        standalone: join(appRoot, 'standalone.js')
      },
      output: { entryFileNames: '[name].js', chunkFileNames: '[hash].js' }
    }
  }
});
for (const item of site) {
  assert.equal(item.type, 'chunk');
  save(item.fileName, item.code);
}
copyFileSync(join(appRoot, 'app.css'), join(out, 'app.css'));
const svg = file => 'data:image/svg+xml,' + encodeURIComponent(read(file));
save(
  'preview.css',
  read('preview.css').replace(
    'url(printer.svg)',
    'url("' + svg('printer.svg') + '")'
  )
);
const index = read('index.html')
  .replaceAll('icon.svg', svg('icon.svg'))
  .replace('<!-- versions -->', JSON.stringify(versions))
  .replace(
    '<!-- controls -->',
    catalog
      .map(
        ({ slug, name }) => `<a href="#${slug}" data-slug="${slug}">${name}</a>`
      )
      .join('\n')
  );
save('index.html', index);
removeDir(join(parent, 'kits'));
renameSync(out, join(parent, 'kits'));
