import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

import {
  kitNames,
  packedLoader,
  unpackKit
} from '../internal/contracts/packed.mjs';
import { checkServerControls } from './check-server-controls.mjs';
import { checkContract } from './kit95-contract.mjs';
import { execNodeCli, runPackageManager } from './portable.mjs';
import {
  collectStaticExportTargets,
  STANDALONE_CONTROLS
} from './standalone-controls.ts';

const [name, destination, ...extra] = process.argv.slice(2);
assert.ok(
  Object.hasOwn(kitNames, name) &&
    destination &&
    !destination.startsWith('-') &&
    !extra.length,
  'Pass one kit name and an output directory.'
);
const root = join(import.meta.dirname, '..');
const folder = join(root, 'packages', name);
const readPackage = path =>
  JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'));
const source = readPackage(folder);
assert.equal(source.name, name);
assert.ok(!source.private);
assert.match(source.version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/);
const output = resolve(destination);
for (const kit of Object.keys(kitNames)) {
  const dist = join(root, 'packages', kit, 'dist');
  assert.ok(
    output !== dist && !output.startsWith(dist + sep),
    'Keep candidates outside the build output of ' + kit
  );
}
const file = name + '-' + source.version + '.tgz';
const target = join(output, file);
const checksum = target + '.sha256';
using stage = mkdtempDisposableSync(join(tmpdir(), 'candidate-'));
const archive = join(stage.path, file);

// Build only this package. The packed consumer must resolve the public
// paths even if no sibling library has ever been built.
runPackageManager('pnpm', ['run', 'build'], { cwd: folder, stdio: 'inherit' });
runPackageManager('pnpm', ['pack', '--out', archive], {
  cwd: folder,
  stdio: ['ignore', 'pipe', 'inherit'],
  maxBuffer: 8 * 1024 * 1024
});
assert.equal(unpackKit(stage.path, archive), name);
const packed = join(stage.path, 'node_modules', name);
assert.deepEqual(
  new Set(readdirSync(packed)),
  new Set(['dist', 'LICENSE', 'package.json', 'README.md'])
);
const manifest = readPackage(packed);
for (const key of [
  'name',
  'version',
  'exports',
  'peerDependencies',
  'peerDependenciesMeta',
  'sideEffects'
]) {
  assert.deepEqual(manifest[key], source[key], key);
}
assert.equal(manifest.type, 'module');
assert.deepEqual(manifest.dependencies ?? {}, {});
assert.deepEqual(manifest.optionalDependencies ?? {}, {});
assert.equal(manifest.repository.directory, 'packages/' + name);
for (const field of ['main', 'module', 'types']) {
  if (manifest[field])
    assert.ok(statSync(join(packed, manifest[field])).isFile(), field);
}
assert.doesNotMatch(
  JSON.stringify(manifest),
  /workspace:|@windows-kits\/|"require":/
);
for (const { subpath, target: path } of collectStaticExportTargets(
  manifest.exports
)) {
  if (name === 'kit95' && subpath === './package.json')
    assert.equal(path, subpath);
  else assert.ok(path.startsWith('./dist/') && !path.includes('..'), path);
  assert.ok(statSync(join(packed, path)).isFile(), path);
}
if (name === 'kit95') {
  checkContract(packed);
  const notes = readFileSync(join(packed, 'README.md'), 'utf8');
  for (const url of [
    'https://fontstruct.com/fontstructions/show/1384746',
    'https://fontstruct.com/fontstructions/show/1384862',
    'https://creativecommons.org/licenses/by-sa/3.0/'
  ])
    assert.ok(notes.includes(url), 'Missing font credit ' + url);
}
await checkServerControls(await packedLoader(stage.path, name), name);
execNodeCli(join(import.meta.dirname, 'check-consumers.mjs'), [archive], {
  cwd: root,
  stdio: 'inherit'
});

// Retrying a release is safe only when the bytes match. Do not overwrite
// an older candidate or its checksum after a version has been chosen.
const bytes = readFileSync(archive);
const digest = createHash('sha256').update(bytes).digest('hex');
const line = digest + '  ' + file + '\n';
mkdirSync(output, { recursive: true });
if (existsSync(target))
  assert.ok(
    bytes.equals(readFileSync(target)),
    'A different archive already exists for ' + file
  );
if (existsSync(checksum))
  assert.equal(
    readFileSync(checksum, 'utf8'),
    line,
    'Checksum differs for ' + file
  );
if (!existsSync(target)) copyFileSync(archive, target, constants.COPYFILE_EXCL);
if (!existsSync(checksum)) writeFileSync(checksum, line, { flag: 'wx' });
console.log(
  target,
  bytes.length,
  'bytes',
  STANDALONE_CONTROLS.length,
  'families'
);
console.log(line.trimEnd());
