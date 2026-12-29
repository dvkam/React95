import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { kitNames, unpackKit } from '../internal/contracts/packed.mjs';
import { execNodeCli, linkDirectory, resolvePackageBin } from './portable.mjs';
import { buildPackageExports } from './standalone-controls.ts';

const peers = {
  dom: [],
  react: ['react', 'react-dom', '@types/react', '@types/react-dom'],
  vue: ['vue'],
  solid: ['solid-js'],
  svelte: ['svelte'],
  angular: ['@angular/core']
};
const dependencies = Object.values(peers).flat();
const tsc = resolvePackageBin('typescript', 'tsc');

// Use the catalog, so omitting a public path from a packed manifest fails here.
const entries = Object.entries(buildPackageExports())
  .filter(([path, target]) => target.import && !path.includes('/themes'))
  .map(([path]) => path.slice(1));

function adapter(path) {
  if (/\/(dom|core|server|hydrate|keyboard|enhance)$/.test(path)) return 'dom';
  if (!path.slice(1).includes('/')) return 'react';
  return path
    .replace(/\/attachment$/, '')
    .split('/')
    .at(-1);
}

function check(archive, app, selected) {
  using temp = mkdtempDisposableSync(join(tmpdir(), 'kit-consumer-'));
  const cwd = temp.path;
  const kit = unpackKit(cwd, archive);
  const modules = join(cwd, 'node_modules');
  const manifest = join(modules, kit, 'package.json');
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  const runtime = dependencies.filter(name => !name.startsWith('@types/'));
  assert.deepEqual(Object.keys(pkg.peerDependencies).sort(), runtime.sort());
  for (const name of runtime)
    assert.equal(pkg.peerDependenciesMeta[name].optional, true);
  assert.deepEqual(pkg.dependencies ?? {}, {});
  for (const name of selected) {
    const link = join(modules, name);
    mkdirSync(dirname(link), { recursive: true });
    linkDirectory(join(import.meta.dirname, '../node_modules', name), link);
  }

  // Check lookup paths from inside the installed kit, including parent directories.
  const lookup = createRequire(manifest).resolve;
  for (const name of [...dependencies, ...Object.keys(kitNames)]) {
    if (name === kit || selected.includes(name)) continue;
    for (const path of lookup.paths(name))
      assert.ok(
        !existsSync(join(path, name)),
        'Unexpected dependency ' + join(path, name)
      );
  }

  const paths = entries.filter(path => adapter(path) === app);
  const source = paths.map(
    (path, i) => `import * as api${i} from '${kit}${path}'; void api${i};`
  );
  writeFileSync(join(cwd, 'consumer.mts'), source.join('\n'));
  const options = { cwd, stdio: 'inherit' };
  execNodeCli(
    tsc,
    [
      '--ignoreConfig',
      '--strict',
      '--skipLibCheck',
      'false',
      '--target',
      'esnext',
      '--module',
      'nodenext',
      '--noEmit',
      'consumer.mts'
    ],
    options
  );
  execNodeCli(join(cwd, 'consumer.mts'), [], options);
  console.log(kit, app, paths.length, 'imports passed');
}

const archives = process.argv.slice(2);
assert.ok(archives.length, 'Pass one or more packed kit archives.');
for (const archive of archives)
  for (const [app, selected] of Object.entries(peers))
    check(archive, app, selected);
