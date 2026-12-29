import { join } from 'node:path';

import { build } from 'vite';

// Each document runs its own React instance. The playground and both kinds
// of preview can reuse the same HTTP response, even when opened directly.
export async function buildReact(examples, assets, notices) {
  const host = join(examples, 'react');
  const id = join(import.meta.dirname, 'preview-runtime.mjs');
  const result = await build({
    root: host,
    configFile: false,
    logLevel: 'error',
    resolve: { dedupe: ['react', 'react-dom'] },
    build: {
      target: 'es2026',
      license: notices.license,
      write: false,
      rolldownOptions: {
        input: id,
        preserveEntrySignatures: 'strict',
        output: { entryFileNames: 'react-[hash].js' }
      }
    }
  });
  const output = notices.collect(result.output);
  const [entry] = output;
  if (output.length !== 1 || entry.type !== 'chunk' || entry.imports.length)
    throw Error('Expected one React runtime');
  assets.set('catalog/js/' + entry.fileName, entry.code);
  function share(prefix) {
    const runtime = prefix + entry.fileName;
    return {
      name: 'shared-react',
      enforce: 'pre',
      resolveId(source) {
        if (['react', 'react/jsx-runtime', 'react-dom/client'].includes(source))
          return { id: runtime, external: 'absolute' };
      }
    };
  }
  const artwork = await build({
    root: join(host, 'controls'),
    base: './',
    configFile: false,
    logLevel: 'error',
    plugins: [share('../../../catalog/js/')],
    build: {
      write: false,
      target: 'es2026',
      modulePreload: { polyfill: false }
    }
  });
  return { entry, share, artwork: artwork.output };
}
