import assert from 'node:assert/strict';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import { extractTarGz } from '../../scripts/portable.mjs';
import { kitNames } from '../kits.mjs';

export { kitNames };

const frameworks = {
  '@angular': 'angular',
  react: 'react',
  'react-dom': 'react',
  'solid-js': 'solid',
  '@solidjs': 'solid',
  vue: 'vue',
  '@vue': 'vue',
  svelte: 'svelte'
};

// Unpack beside the temporary entry points. The parent app supplies its peers.
export function unpackKit(root, archive) {
  const staging = join(root, 'node_modules', 'staging');
  extractTarGz(archive, staging, { strip: 1 });
  const { name } = JSON.parse(
    readFileSync(join(staging, 'package.json'), 'utf8')
  );
  assert.ok(Object.hasOwn(kitNames, name), 'Unexpected kit ' + name);
  renameSync(staging, join(root, 'node_modules', name));
  return name;
}

export async function packedLoader(directory, name) {
  const entry = join(directory, 'use.mjs');
  writeFileSync(entry, `export const load = path=>import('${name}/'+path);`);
  const { load } = await import(pathToFileURL(entry).href);
  return load;
}

export function checkChunk(chunk, kit, app) {
  for (const path of Object.keys(chunk.modules)) {
    const dependency = path
      .replaceAll('\\', '/')
      .split('/node_modules/')
      .at(-1)
      .split('/')[0];
    if (Object.hasOwn(kitNames, dependency))
      assert.equal(dependency, kit, kit + ' loads ' + path);
    if (Object.hasOwn(frameworks, dependency))
      assert.equal(frameworks[dependency], app, app + ' loads ' + path);
  }
}

// Keep the six locked consumer installations intact. Additional tarballs
// live in each check's disposable build directory.
export function kitOptions(options = {}) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      kit: { type: 'string' },
      'all-browsers': { type: 'boolean' },
      ...options
    }
  });
  assert.equal(
    positionals.length,
    1,
    'Pass the directory created by verify:package --examples.'
  );
  return { examples: resolve(positionals[0], 'examples'), values };
}
