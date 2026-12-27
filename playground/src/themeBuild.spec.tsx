// @vitest-environment node
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

import { build, normalizePath } from 'vite';

import themes from '../../src/common/themes';

it('preserves every theme field and token order in the production playground', async () => {
  const input = resolve(
    import.meta.dirname,
    '../../src/common/themes/index.ts'
  );
  const result = await build({
    configFile: resolve(import.meta.dirname, '../vite.config.mjs'),
    logLevel: 'error',
    build: {
      write: false,
      rolldownOptions: {
        input,
        preserveEntrySignatures: 'strict',
        output: { format: 'cjs', exports: 'default' }
      }
    }
  });
  if (!('output' in result)) throw new Error('Expected a single build');
  const [entry] = result.output;

  // A missed path match would silently bundle all 59 individual modules.
  expect(entry.moduleIds.map(normalizePath)).toEqual([normalizePath(input)]);
  const compiled = { exports: {} };
  runInNewContext(entry.code, { module: compiled });
  expect(JSON.stringify(compiled.exports)).toBe(JSON.stringify(themes));
});
