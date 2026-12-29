// @vitest-environment node
import { resolve } from 'node:path';

import { build, normalizePath } from 'vite';

import themes from '../../packages/kit95/src/common/themes';

it('preserves every theme field and token order in the production playground', async () => {
  const input = resolve(
    import.meta.dirname,
    '../../packages/kit95/src/common/themes/index.ts'
  );
  const result = await build({
    configFile: resolve(import.meta.dirname, '../vite.config.mjs'),
    logLevel: 'error',
    build: {
      write: false,
      rolldownOptions: {
        input,
        preserveEntrySignatures: 'strict',
        output: { format: 'es' }
      }
    }
  });
  if (!('output' in result)) throw new Error('Expected a single build');
  const [entry] = result.output;

  // A missed path match would silently bundle all 59 individual modules.
  expect(entry.moduleIds.map(normalizePath)).toEqual([normalizePath(input)]);
  const url = `data:text/javascript;base64,${Buffer.from(entry.code).toString('base64')}`;
  const compiled: unknown = await import(/* @vite-ignore */ url);
  expect(JSON.stringify(compiled)).toBe(JSON.stringify({ default: themes }));
});
