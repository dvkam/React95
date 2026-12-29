import assert from 'node:assert/strict';
import {
  existsSync,
  mkdtempDisposableSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync
} from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';

import { build } from 'vite';

import { kitNames } from '../internal/kits.mjs';
import { materialize } from '../internal/renderers/materialize.mjs';
import { buildTypes } from './build-types.mjs';
import { removeDir } from './portable.mjs';
import {
  STANDALONE_CONTROLS,
  getControlPackageExports,
  getStandaloneViteEntries,
  stripSourceExtension
} from './standalone-controls.ts';

const workspace = resolve(import.meta.dirname, '..');
const kit = process.cwd();
const pkg = JSON.parse(readFileSync(join(kit, 'package.json'), 'utf8'));
const namespace = pkg.name;
assert.equal(kit, join(workspace, 'packages', namespace));
const families = STANDALONE_CONTROLS;
const services = [
  'server',
  'fields/server',
  'hydrate',
  'hydrate/angular',
  'hydrate/solid',
  'hydrate/svelte',
  'hydrate/vue'
];
const themes = ['original', 'highContrast'];
const effects = namespace === 'kitvista' ? ['glass'] : [];
const entry = { types: './dist/react.d.ts', import: './dist/react.js' };
const paths = { '.': entry, './react': entry };
for (const name of services)
  paths['./' + name] = {
    types: './dist/' + name + '.d.ts',
    import: './dist/' + name + '.js'
  };
for (const name of [
  'common',
  'controls',
  ...effects,
  ...themes.map(name => 'themes/' + name)
])
  paths['./' + name + '.css'] = './dist/' + name + '.css';
for (const family of families) {
  for (const [path, target] of Object.entries(
    getControlPackageExports(family)
  )) {
    if (typeof target !== 'string') paths[path] = target;
  }
  paths['./' + family.slug + '.css'] = './dist/' + family.slug + '.css';
}
if (process.argv.includes('--sync')) {
  pkg.exports = paths;
  writeFileSync(join(kit, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  process.exit(0);
}
assert.deepEqual(
  pkg.exports,
  paths,
  'Run pnpm run build --sync in ' + namespace + ' to update the public paths.'
);

using stage = mkdtempDisposableSync(join(kit, '.build-'));
const src = materialize(stage.path, namespace);
const write = (name, body) => writeFileSync(join(src, name), body);
const styles = name => readFileSync(join(kit, 'styles', name + '.css'), 'utf8');
const input = getStandaloneViteEntries(stage.path, families);
write(
  'react.ts',
  families
    .map(f => "export * from './" + stripSourceExtension(f.source) + "';")
    .join('\n')
);
input.react = join(src, 'react.ts');
for (const name of services) input[name] = join(src, name + '.ts');

const declarations = Object.values(input).map(path =>
  relative(stage.path, path)
);
writeFileSync(
  join(stage.path, 'tsconfig.build.index.json'),
  JSON.stringify({
    extends: join(workspace, 'tsconfig.json'),
    compilerOptions: {
      declaration: true,
      emitDeclarationOnly: true,
      noEmit: false,
      skipLibCheck: false,
      outDir: './dist',
      rootDir: './src'
    },
    files: ['types/globals.d.ts', ...declarations],
    include: [],
    exclude: []
  })
);

// Collect all structural CSS before the kit-specific rules. Preserve one
// stylesheet per public entry, including embedded controls like the date field.
function style(name, css) {
  const file = name + '.css';
  write(file, css);
  input[name + '.css'] = join(src, file);
}
const common = styles('common');
style('common', common);
for (const name of effects) style(name, styles(name));
const imports = [],
  overrides = [];
const uses = {
  'color-input': ['button', 'separator'],
  monitor: ['scrollview'],
  'date-picker': [
    'button',
    'number-input',
    'select',
    'toolbar',
    'window',
    'scrollview'
  ],
  'text-input': ['scrollview'],
  'filter-bar': ['button'],
  'presence-group': ['button'],
  'token-field': ['button'],
  'version-compare': ['button', 'frame', 'slider']
};
for (const { slug, css } of families) {
  const files =
    slug === 'tabs'
      ? [
          'Tabs/Tabs.css',
          'Tabs/Surface.css',
          'Tabs/TabBody.css',
          'Tabs/Tab.css'
        ]
      : slug === 'hourglass'
        ? []
        : [css.source];
  const base = files.map(file => "@import './" + file + "';").join('\n');
  const extra = styles(slug);
  const parts = (uses[slug] ?? []).map(styles);
  style(slug, [base, common, ...parts, extra].join('\n'));
  imports.push(base);
  overrides.push(extra);
}
style('controls', [...imports, common, ...overrides].join('\n'));
mkdirSync(join(src, 'themes'));
for (const name of themes) style('themes/' + name, styles(name));

await build({
  configFile: false,
  root: stage.path,
  logLevel: 'warn',
  build: {
    target: 'es2026',
    cssCodeSplit: true,
    cssMinify: 'lightningcss',
    minify: 'oxc',
    lib: { entry: input, formats: ['es'] },
    rolldownOptions: {
      external: id =>
        !id.startsWith('.') && !isAbsolute(id) && !id.startsWith('\0'),
      output: {
        preserveModules: true,
        preserveModulesRoot: src,
        minify: true,
        entryFileNames: '[name].js'
      }
    }
  }
});
buildTypes(stage.path);
const dist = join(stage.path, 'dist');
for (const target of Object.values(paths)) {
  for (const path of typeof target === 'string'
    ? [target]
    : Object.values(target)) {
    assert.ok(existsSync(join(stage.path, path)), 'Missing ' + path);
  }
}
const others = Object.keys(kitNames).filter(name => name !== namespace);
const foreignKit = new RegExp(others.join('|'), 'i');
for (const file of readdirSync(dist, { recursive: true })) {
  if (!/\.(?:js|css|ts)$/.test(file)) continue;
  const code = readFileSync(join(dist, file), 'utf8');
  // The existing ownership keys predate the workspace. They identify DOM
  // nodes across bundles and never appear in selectors or import paths.
  const scoped = /common[\\/](elementProps|nativeChoice)\.js$/.test(file)
    ? code.replace(/(["'`])kit95\.(?:activeControl|selectedRadio)\1/g, '')
    : code;
  assert.doesNotMatch(scoped, foreignKit, file);
  assert.doesNotMatch(code, /@windows-kits\/|\.\.\/internal\//, file);
}
removeDir(join(kit, 'dist'));
renameSync(dist, join(kit, 'dist'));
console.log(namespace + ' built ' + families.length + ' families.');
