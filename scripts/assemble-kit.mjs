import {
  cpSync,
  mkdtempDisposableSync,
  readFileSync,
  renameSync,
  writeFileSync
} from 'node:fs';
import { join, resolve } from 'node:path';

import { build } from 'vite';

import { materialize, sources } from '../internal/renderers/materialize.mjs';
import { kitConfig } from '../packages/kit95/build.ts';
import { buildTypes } from './build-types.mjs';
import { removeDir, execNodeCli } from './portable.mjs';

const root = resolve(import.meta.dirname, '..');
const kit = join(root, 'packages/kit95');
const renderers = join(root, 'internal/renderers');
using stage = mkdtempDisposableSync(join(kit, '.build-'));
const src = join(stage.path, 'src');
cpSync(join(kit, 'src'), src, sources);
materialize(stage.path, 'kit95');
for (const name of [
  'tsconfig.build.index.json',
  'tsconfig.build.themes.json'
]) {
  const config = JSON.parse(readFileSync(join(renderers, name), 'utf8'));
  config.extends = resolve(renderers, config.extends);
  writeFileSync(join(stage.path, name), JSON.stringify(config));
}

await build({ ...kitConfig(stage.path), configFile: false });
buildTypes(stage.path);
execNodeCli(join(root, 'scripts/build-theme-css.mjs'), [stage.path], {
  stdio: 'inherit'
});
removeDir(join(kit, 'dist'));
renameSync(join(stage.path, 'dist'), join(kit, 'dist'));
