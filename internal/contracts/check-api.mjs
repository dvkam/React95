import assert from 'node:assert/strict';
import {
  mkdtempDisposableSync,
  readFileSync,
  readdirSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

import { checkServerControls } from '../../scripts/check-server-controls.mjs';
import { bindings, checkContract } from '../../scripts/kit95-contract.mjs';
import { STANDALONE_CONTROLS } from '../../scripts/standalone-controls.ts';
import { checkOwnership } from './check-ownership.mjs';
import { kitNames, unpackKit } from './packed.mjs';

const [baseline, ...archives] = process.argv.slice(2);
assert.ok(
  baseline && archives.length,
  'Pass the Kit95 tarball followed by the other kit tarballs.'
);
using reference = mkdtempDisposableSync(join(tmpdir(), 'kit-reference-'));
assert.equal(unpackKit(reference.path, baseline), 'kit95');
const original = join(reference.path, 'node_modules/kit95');
checkContract(original);
const read = (root, file) =>
  readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n');
const manifest = root => JSON.parse(read(root, 'package.json'));
const frozen = manifest(original);

function declaration(root, file) {
  // The other kits export React directly. Kit95's index also exposes
  // legacy palette helpers. Both point to the same component props.
  return read(root, file)
    .replace(/\/\/# sourceMappingURL=.*$/m, '')
    .replaceAll('import("../index.js")', 'import("../react.js")')
    .trimEnd();
}

// Follow the public type graph, including private helpers referenced by props.
// Kit95 also ships legacy themes and a reset outside that graph.
function typeGraph(root, entries) {
  const files = new Set(entries.map(path => join(path)));
  for (const file of files) {
    for (const match of declaration(root, file).matchAll(
      /['"](\.{1,2}\/[^'"]+)\.js['"]/g
    )) {
      files.add(join(dirname(file), match[1] + '.d.ts'));
    }
  }
  return files;
}

async function loader(directory, name) {
  const entry = join(directory, 'use.mjs');
  writeFileSync(entry, `export const load = path=>import('${name}/'+path);`);
  const { load } = await import(pathToFileURL(entry).href);
  return load;
}
const load95 = await loader(reference.path, 'kit95');
for (const archive of archives) {
  // One tarball per consumer. A missing dependency must not resolve
  // through the checkout, a second kit or an installed framework.
  using consumer = mkdtempDisposableSync(join(tmpdir(), 'kit-consumer-'));
  const name = unpackKit(consumer.path, archive);
  assert.notEqual(name, 'kit95');
  const root = join(consumer.path, 'node_modules', name);
  const pkg = manifest(root);
  assert.deepEqual(pkg.peerDependencies, frozen.peerDependencies);
  assert.deepEqual(pkg.peerDependenciesMeta, frozen.peerDependenciesMeta);
  assert.deepEqual(pkg.dependencies ?? {}, {});
  for (const { slug } of STANDALONE_CONTROLS) {
    assert.ok(pkg.exports['./' + slug + '.css'], slug);
    for (const adapter of [
      'dom',
      'react',
      'angular',
      'solid',
      'svelte',
      'vue'
    ]) {
      const path = './' + slug + '/' + adapter;
      assert.deepEqual(
        pkg.exports[path],
        frozen.exports[path],
        name + ' ' + path
      );
    }
  }
  for (const [path, target] of Object.entries(pkg.exports)) {
    if (typeof target === 'string') {
      const css = read(root, target);
      assert.ok(css.includes(name + '-'), name + ' ' + path);
      continue;
    }
    const source = path === '.' ? './react' : path;
    assert.deepEqual(target, frozen.exports[source], name + ' ' + path);
    for (const file of [target.import, target.node].filter(Boolean)) {
      assert.equal(
        bindings(root, file),
        bindings(original, file),
        name + ' ' + file
      );
    }
  }
  const entries = Object.values(pkg.exports)
    .filter(target => typeof target !== 'string')
    .map(target => target.types);
  const required = typeGraph(original, entries);
  assert.deepEqual(typeGraph(root, entries), required);
  const declarations = readdirSync(join(root, 'dist'), {
    recursive: true
  }).filter(file => file.endsWith('.d.ts'));
  for (const file of declarations) {
    const path = join('dist', file);
    const expected = declaration(original, path)
      .replaceAll('kit95', name)
      .replaceAll('Kit95', kitNames[name]);
    assert.equal(declaration(root, path), expected, name + ' ' + String(file));
  }
  const load = await loader(consumer.path, name);
  await checkOwnership(load95, load);
  await checkServerControls(load, name);
  console.log(
    name,
    STANDALONE_CONTROLS.length * 6,
    'renderer paths and',
    declarations.length,
    'declarations matched Kit95'
  );
}
