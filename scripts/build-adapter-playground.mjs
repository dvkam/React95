import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

import { build } from 'vite';

import { buildCatalog } from './build-catalog.mjs';
import { catalog } from './catalog-examples.mjs';

assert.ok(
  process.argv[2],
  'Pass the directory created by verify:package --examples.'
);
const examples = resolve(process.argv[2], 'examples');
const assets = new Map();
function preview(url, bodies) {
  return {
    url,
    gzip: bodies.reduce(
      (size, body) => size + gzipSync(body, { level: 6 }).length,
      0
    ),
    br: bodies.reduce(
      (size, body) =>
        size +
        brotliCompressSync(body, {
          params: { [constants.BROTLI_PARAM_QUALITY]: 6 }
        }).length,
      0
    )
  };
}
const { ticket } = await import(
  pathToFileURL(join(examples, 'html/ticket.mjs')).href
);
const printPage = await ticket();
assets.set('ticket.html', printPage);
const pages = { ticket: preview('./ticket.html', [printPage]) };
for (const app of ['html', 'react', 'vue', 'angular', 'solid', 'svelte']) {
  await buildCatalog(examples, app, assets);
  const dist = join(
    examples,
    app,
    'dist/controls',
    app === 'angular' ? 'browser' : ''
  );
  const prefix = 'adapters/' + app + '/';
  const page = readFileSync(join(dist, 'index.html'), 'utf8').replaceAll(
    '"/assets/',
    '"./assets/'
  );
  const bodies = [Buffer.from(page)];
  assets.set(prefix + 'index.html', page);
  for (const name of readdirSync(dist, { recursive: true })) {
    if (!/\.(css|js)$/.test(name)) continue;
    const source = readFileSync(join(dist, name));
    assets.set(prefix + name.split(sep).join('/'), source);
    bodies.push(source);
  }
  assert.equal(
    bodies.length,
    3,
    app + ' needs one HTML, stylesheet and script'
  );
  pages[app] = preview('./' + prefix + 'index.html', bodies);
}
await build({
  configFile: join(import.meta.dirname, '../playground/vite.config.mjs'),
  define: {
    __KIT95_ADAPTERS__: JSON.stringify(pages),
    __KIT95_CATALOG__: JSON.stringify(catalog)
  },
  plugins: [
    {
      name: 'packed-adapter-previews',
      buildStart() {
        for (const [fileName, source] of assets)
          this.emitFile({ type: 'asset', fileName, source });
      }
    }
  ]
});
