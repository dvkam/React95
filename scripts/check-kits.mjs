import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempDisposableSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { kitNames, unpackKit } from '../internal/contracts/packed.mjs';
import { execNodeCli } from './portable.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'all-browsers': { type: 'boolean' } }
});
assert.equal(
  positionals.length,
  2,
  'Pass the packed example directory and the candidate directory.'
);
const [apps, output] = positionals.map(value => resolve(value));
const scripts = import.meta.dirname;
const flags = values['all-browsers'] ? ['--all-browsers'] : [];
const directory = join(apps, 'examples');
const adapters = ['html', 'react', 'vue', 'angular', 'solid', 'svelte'];

function manifest(root) {
  return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
}

function archive(kit) {
  const { version } = manifest(join(scripts, '../packages', kit));
  const file = kit + '-' + version + '.tgz';
  const path = join(output, file);
  const bytes = readFileSync(path);
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(
    readFileSync(path + '.sha256', 'utf8'),
    digest + '  ' + file + '\n',
    'Checksum differs for ' + file
  );
  console.log(file, digest);
  return path;
}

// Each locked app gets its own copy of Kit95. A new kit95 tarball next to
// last week's apps can pass isolated checks while testing stale CSS in a browser.
function verifyInstalls(reference) {
  function inventory(root) {
    const dist = join(root, 'dist');
    return readdirSync(dist, { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile())
      .map(entry => relative(dist, join(entry.parentPath, entry.name)))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }
  const files = inventory(reference);
  const installs = [
    apps,
    ...adapters.map(app => join(directory, app, 'node_modules', 'kit95'))
  ];
  for (const install of installs) {
    assert.deepEqual(manifest(install), manifest(reference), install);
    assert.deepEqual(inventory(install), files, install);
  }
  for (const file of files) {
    const expected = readFileSync(join(reference, 'dist', file));
    for (const install of installs) {
      const actual = join(install, 'dist', file);
      assert.ok(
        expected.equals(readFileSync(actual)),
        'Recreate the example apps. Installed file differs: ' + actual
      );
    }
  }
  console.log(
    'Kit95 matches all six apps, including',
    files.length,
    'built files per install.'
  );
}

const kits = Object.keys(kitNames);
const others = kits.filter(name => name !== 'kit95');
const archives = new Map(kits.map(name => [name, archive(name)]));
using temp = mkdtempDisposableSync(join(tmpdir(), 'check-kits-'));
for (const [name, path] of archives) {
  assert.equal(unpackKit(temp.path, path), name);
  const installation = join(temp.path, 'node_modules', name);
  const pkg = manifest(installation);
  assert.equal(
    pkg.version,
    manifest(join(scripts, '../packages', name)).version
  );
  if (name === 'kit95') verifyInstalls(installation);
}

function check(script, args) {
  console.time(script);
  execNodeCli(join(scripts, script + '.mjs'), args, { stdio: 'inherit' });
  console.timeEnd(script);
}
const paths = others.map(kit => archives.get(kit));
const all = [archives.get('kit95'), ...paths];
check('../internal/contracts/check-api', all);
check('../internal/contracts/check-pilot', [apps, ...paths, ...flags]);
check('check-styles', [apps, ...all, ...flags]);
check('check-nesting', [
  apps,
  ...all.flatMap(path => ['--archive', path]),
  ...flags
]);
for (const kit of kits) {
  console.log('Testing', kit);
  const args = [apps, ...flags];
  if (kit !== 'kit95') {
    args.push('--kit', archives.get(kit));
    check('check-packed-styles', args);
  }
  check('check-hydration', args);
  check('check-server-hosts', args);
  check('check-parity', [...args, '--actions']);
}
console.log(
  'Passed',
  kits.length,
  'kits in',
  flags.length ? 3 : 1,
  'browser engines.'
);
