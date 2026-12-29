import assert from 'node:assert/strict';
import {
  cpSync,
  mkdtempDisposableSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync
} from 'node:fs';
import { join, resolve, sep } from 'node:path';

import { build } from 'vite';

import { kitConfig } from '../packages/kit95/build.ts';
import { buildTypes } from './build-types.mjs';
import { removeDir, execNodeCli } from './portable.mjs';

// Keep relative module paths identical inside each tarball. During development
// the re-exports point at shared source. The build uses the source directly.
const root = resolve(import.meta.dirname, '..');
const kit = join(root, 'packages/kit95');
const behavior = join(root, 'internal/behavior/src');
using stage = mkdtempDisposableSync(join(kit, '.build-'));
const src = join(stage.path, 'src');
cpSync(join(kit, 'src'), src, { recursive: true });
for (const file of readdirSync(behavior, { recursive: true })) {
  if (!file.endsWith('.ts')) continue;
  const target = join(src, file);
  const entry = file.slice(0, -3).split(sep).join('/');
  assert.equal(
    readFileSync(target, 'utf8').trim(),
    `export * from '../../../../internal/behavior/src/${entry}';`
  );
  cpSync(join(behavior, file), target);
}

cpSync(join(kit, 'types'), join(stage.path, 'types'), { recursive: true });
for (const name of [
  'tsconfig.build.index.json',
  'tsconfig.build.themes.json'
]) {
  const config = JSON.parse(readFileSync(join(kit, name), 'utf8'));
  config.extends = resolve(kit, config.extends);
  writeFileSync(join(stage.path, name), JSON.stringify(config));
}

await build({ ...kitConfig(stage.path), configFile: false });
buildTypes(stage.path);
execNodeCli(join(root, 'scripts/build-theme-css.mjs'), [stage.path], {
  stdio: 'inherit'
});
removeDir(join(kit, 'dist'));
renameSync(join(stage.path, 'dist'), join(kit, 'dist'));
