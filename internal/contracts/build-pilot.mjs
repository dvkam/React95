import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdtempDisposableSync,
  readFileSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { build } from 'vite';

import { execNodeCli } from '../../scripts/portable.mjs';
import { checkChunk, unpackKit } from './packed.mjs';

const fixtures = join(import.meta.dirname, 'fixtures');
const styles = [
  'themes/original',
  'window',
  'tabs',
  'text-input',
  'number-input',
  'select',
  'button'
];

// Each entry can load its framework and helpers shared with the other entries.
// A shared chunk must never make one kit depend on another.
function checkImports(output, kit, app) {
  const files = new Set([kit + '.js']);
  for (const name of files) {
    const chunk = output.find(item => item.fileName === name);
    assert.equal(chunk?.type, 'chunk', name);
    checkChunk(chunk, kit, app);
    for (const dependency of [...chunk.imports, ...chunk.dynamicImports])
      files.add(dependency);
  }
}

// The examples have separate, locked framework installs with the packed Kit95.
// Keep the extra kits local to a temporary consumer in each example.
export async function buildPilot(examples, app, archives) {
  const directory = join(examples, app);
  using scratch = mkdtempDisposableSync(join(directory, 'contracts-'));
  const root = scratch.path;
  const kits = ['kit95', ...archives.map(archive => unpackKit(root, archive))];
  assert.equal(new Set(kits).size, kits.length, 'Duplicate kit');
  const extension =
    app === 'react' ? '.tsx' : app === 'svelte' ? '.svelte.ts' : '.ts';
  const source = readFileSync(join(fixtures, app + extension), 'utf8');
  copyFileSync(join(fixtures, 'settings.ts'), join(root, 'settings.ts'));
  const input = {};
  for (const kit of kits) {
    writeFileSync(
      join(root, kit + extension),
      source.replaceAll("'kit95/", "'" + kit + '/')
    );
    input[kit] = join(root, kit + '.mjs');
    writeFileSync(
      input[kit],
      [
        ...(app === 'html'
          ? [`export {mountRadio} from '${kit}/radio/dom';`]
          : []),
        ...styles.map(style => `import '${kit}/${style}.css';`),
        `export { mount } from './${kit}${extension}';`
      ].join('\n')
    );
  }
  execNodeCli(
    join(directory, 'node_modules/typescript/bin/tsc'),
    [
      '--ignoreConfig',
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      'false',
      '--module',
      'preserve',
      '--target',
      'esnext',
      '--jsx',
      'react-jsx',
      ...kits.map(kit => kit + extension)
    ],
    { cwd: root, stdio: 'inherit' }
  );

  const { output } = await build({
    root,
    logLevel: 'error',
    configFile: app === 'svelte' ? join(directory, 'vite.config.ts') : false,
    build: {
      write: false,
      target: 'esnext',
      rolldownOptions: {
        input,
        preserveEntrySignatures: 'strict',
        output: {
          entryFileNames: '[name].js',
          assetFileNames: '[name][extname]'
        }
      }
    }
  });
  const assets = new Map(
    output.map(item => [
      '/' + item.fileName,
      item.type === 'chunk' ? item.code : item.source
    ])
  );
  for (const kit of kits) {
    checkImports(output, kit, app);
    assert.ok(assets.has('/' + kit + '.css'), kit + ' CSS missing');
  }
  const require = createRequire(join(root, 'consumer.mjs'));
  const orders = {};
  for (const kit of kits.slice(1)) {
    const read = name =>
      readFileSync(require.resolve(kit + '/' + name + '.css'), 'utf8');
    const [theme, ...parts] = styles.map(read);
    orders[kit] = [
      parts.join('\n'),
      parts.reverse().join('\n'),
      read('controls')
    ].map(css => theme + '\n' + css);
  }
  return { app, kits, assets, orders };
}
