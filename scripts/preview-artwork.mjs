import assert from 'node:assert/strict';
import { join } from 'node:path';

import { build } from 'vite';

// Six controls in Artwork also have individual catalog entries. Bundle their
// code together for this page and keep only the shared runtime external.
export async function bundleArtwork(root, files, write, separate) {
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
  const compile = (input, entryFileNames, imports = [external]) =>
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
          external: imports,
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
  async function components() {
    if (!separate) return (await compile(input, '[hash].js')).output;
    // Keep the field code shared across eight previews. Bundling the other
    // helpers into each entry saves 33 requests across Solid or Svelte.
    const fields = chunks.find(chunk => chunk.name === 'fields');
    assert.ok(fields);
    const imports = [external, './' + fields.fileName];
    const entries = await Promise.all(
      Object.entries(input).map(async ([name, path]) => {
        const { output } = await compile(
          { [name]: path },
          '[hash].js',
          imports
        );
        return output;
      })
    );
    return [fields, ...entries.flat()];
  }
  const [{ output }, catalog] = await Promise.all([
    compile(join(root, app.fileName), 'artwork-[hash].js'),
    components()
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
