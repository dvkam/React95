import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

import { parseSync } from 'vite';

import { STANDALONE_CONTROLS } from './standalone-controls.ts';

const baseline = new URL('./kit95-api.txt', import.meta.url);

// Preserve the same order across locales and operating systems.
function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function read(root, file) {
  return readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n');
}

// Read the packed ESM files without evaluating an adapter or installing a peer.
export function bindings(root, file) {
  const { module, errors } = parseSync(file, read(root, file));
  assert.deepEqual(errors, [], file);
  const names = module.staticExports.flatMap(group =>
    group.entries.map(({ exportName }) => {
      if (exportName.kind === 'Default') return 'default';
      assert.ok(exportName.name, 'Unresolved export in ' + file);
      return exportName.name;
    })
  );
  return names.sort(compare).join(' ');
}

export function inspectContract(root) {
  const pkg = JSON.parse(read(root, 'package.json'));
  assert.equal(STANDALONE_CONTROLS.length, 34);
  for (const { slug } of STANDALONE_CONTROLS) {
    const css = './' + slug + '.css';
    assert.equal(typeof pkg.exports[css], 'string', css);
    for (const adapter of [
      'dom',
      'react',
      'vue',
      'angular',
      'solid',
      'svelte'
    ]) {
      const path = './' + slug + '/' + adapter;
      const target = pkg.exports[path];
      assert.ok(
        target?.types && target.import,
        'Missing types or ESM for ' + path
      );
    }
  }

  const lines = [
    pkg.name + ' ' + pkg.type,
    'main ' + pkg.main,
    'module ' + pkg.module,
    'types ' + pkg.types,
    'side effects ' + JSON.stringify(pkg.sideEffects),
    'peers ' + JSON.stringify(pkg.peerDependencies),
    'peer metadata ' + JSON.stringify(pkg.peerDependenciesMeta),
    '',
    'Package paths and conditions'
  ];
  const entries = new Set();
  for (const [path, target] of Object.entries(pkg.exports)) {
    // Condition order affects Node resolution. Keep it in the snapshot.
    lines.push(path + ' ' + JSON.stringify(target));
    for (const file of typeof target === 'string'
      ? [target]
      : Object.values(target)) {
      if (file.endsWith('.js') && !file.includes('*')) entries.add(file);
    }
  }

  // The theme wildcard exposes a separate ESM module for every palette.
  for (const file of readdirSync(join(root, 'dist/themes'))) {
    if (file.endsWith('.js')) entries.add('./dist/themes/' + file);
  }
  lines.push('', 'Module bindings');
  for (const file of [...entries].sort(compare))
    lines.push((file + ' ' + bindings(root, file)).trimEnd());

  // A property can change without renaming its export. Compare every .d.ts,
  // including shared types and re-exports, grouped by directory for review.
  const groups = new Map();
  const assets = [];
  const files = readdirSync(join(root, 'dist'), { recursive: true })
    .map(file => file.split(sep).join('/'))
    .sort(compare);
  for (const file of files) {
    if (/^(fonts|images|themes)\//.test(file) && !file.endsWith('.map'))
      assets.push(file);
    if (!file.endsWith('.d.ts')) continue;
    const directory = file.includes('/') ? file.split('/')[0] : '.';
    if (!groups.has(directory)) groups.set(directory, createHash('sha256'));
    const content = read(root, 'dist/' + file)
      .replace(/\/\/# sourceMappingURL=.*$/m, '')
      .trimEnd();
    groups.get(directory).update(file + '\0' + content + '\0');
  }
  lines.push('', 'Declaration groups (SHA-256)');
  for (const [directory, hash] of groups)
    lines.push(directory + ' ' + hash.digest('hex'));
  lines.push('', 'Files covered by wildcard exports', ...assets);
  return lines.join('\n') + '\n';
}

export function checkContract(root) {
  const expected = readFileSync(baseline, 'utf8').replaceAll('\r\n', '\n');
  const actual = inspectContract(root);
  if (actual === expected) return;
  const before = new Set(expected.split('\n'));
  const after = new Set(actual.split('\n'));
  const removed = [...before.difference(after)].map(line => '- ' + line);
  const added = [...after.difference(before)].map(line => '+ ' + line);
  const changes = [...removed, ...added];
  if (!changes.length) changes.push('Line order or duplicate count changed.');
  throw new Error(
    [
      'Kit95 package contract changed. Review scripts/kit95-api.txt.',
      ...changes
    ].join('\n')
  );
}

if (import.meta.main) {
  assert.ok(
    process.argv[2],
    'Pass the directory of an unpacked Kit95 tarball.'
  );
  process.stdout.write(inspectContract(resolve(process.argv[2])));
}
