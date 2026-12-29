import assert from 'node:assert/strict';
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';

import { kitNames } from '../kits.mjs';

const renderer = import.meta.dirname;
const behavior = join(renderer, '../behavior/src');

export const sources = {
  recursive: true,
  filter: path => !/\.(?:spec|stories)\.[^.]+$/.test(path)
};

// Local development uses the original Kit95 namespace. Set classes, custom
// properties, and data attributes before Vite and tsc run.
export function materialize(stage, namespace) {
  assert.ok(Object.hasOwn(kitNames, namespace), namespace);
  const src = join(stage, 'src');
  cpSync(join(renderer, 'src'), src, sources);
  if (namespace !== 'kit95') {
    // Keep the two existing ownership keys. Independent bundles must agree
    // on who controls a native radio group or an occupied hydration host.
    for (const file of readdirSync(src, { recursive: true })) {
      if (!/\.(tsx?|css)$/.test(file)) continue;
      const path = join(src, file);
      const source = readFileSync(path, 'utf8');
      const scoped = source
        .replace(/\bkit95(?=-|\.invalid)/g, namespace)
        .replaceAll('Kit95', kitNames[namespace]);
      if (scoped !== source) writeFileSync(path, scoped);
    }
  }

  // Local re-exports resolve to the private behavior package. Compile the
  // implementations in place so consumers can resolve every relative import.
  for (const file of readdirSync(behavior, { recursive: true })) {
    if (!file.endsWith('.ts')) continue;
    const target = join(src, file);
    const entry = file.slice(0, -3).split(sep).join('/');
    assert.equal(
      readFileSync(target, 'utf8').trim(),
      `export * from '../../../behavior/src/${entry}';`
    );
    cpSync(join(behavior, file), target);
  }
  cpSync(join(renderer, 'types'), join(stage, 'types'), { recursive: true });
  return src;
}
