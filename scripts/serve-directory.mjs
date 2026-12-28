import assert from 'node:assert/strict';
import { resolve } from 'node:path';

import { endpoint } from '../examples/directory/people.mjs';
import { serve } from '../examples/html/benchmark/http.mjs';
import { buildDirectory } from './build-directory.mjs';

assert.ok(
  process.argv[2],
  'Pass the directory created by verify:package --examples.'
);
const examples = resolve(process.argv[2], 'examples');
const app = process.argv[3];
assert.ok(
  !app || ['html', 'vue', 'angular', 'react', 'solid', 'svelte'].includes(app),
  'Unknown example'
);
const files = await buildDirectory(
  examples,
  app || 'html',
  app ? 'lookup' : 'progressive'
);
const server = await serve(files, 'gzip', endpoint);
console.log('Choose reviewers at ' + server.url);
