import assert from 'node:assert/strict';
import { join } from 'node:path';

import { build } from 'vite';

// Six controls in Artwork also have individual catalog entries. Bundle their
// code together for this page and keep only the shared runtime external.
export async function bundleArtwork(root, files, write) {
  // The standalone build supplies the Artwork stylesheet.
  const chunks = files.filter(item => {
    if (item.type === 'chunk') return true;
    assert.ok(item.fileName.endsWith('.css'), item.fileName);
    return false;
  });
  const runtime = chunks.find(chunk => chunk.name === 'shared');
  const app = chunks.find(chunk => chunk.name === 'artwork');
  assert.ok(app && runtime && !runtime.imports.length);
  for (const chunk of chunks) write(chunk.fileName, chunk.code);
  const external = './' + runtime.fileName;
  const compile = (input, entryFileNames) =>
    build({
      root,
      configFile: false,
      logLevel: 'error',
      build: {
        write: false,
        target: 'es2026',
        rolldownOptions: {
          input,
          preserveEntrySignatures: false,
          external: [external],
          output: { entryFileNames, chunkFileNames: '[hash].js' }
        }
      }
    });
  // Split the 34 standalone previews separately so a module used by just
  // one preview and Artwork does not cost that preview another request.
  const input = Object.fromEntries(
    chunks
      .filter(c => c.isEntry && c !== app)
      .map(c => [c.name, join(root, c.fileName)])
  );
  const [{ output }, { output: catalog }] = await Promise.all([
    compile(join(root, app.fileName), 'artwork-[hash].js'),
    compile(input, '[hash].js')
  ]);
  const [entry] = output;
  assert.ok(
    output.length === 1 &&
      entry.type === 'chunk' &&
      !entry.dynamicImports.length
  );
  assert.deepEqual(entry.imports, [runtime.fileName]);
  return { entry, runtime, chunks: [...catalog, runtime, entry] };
}
