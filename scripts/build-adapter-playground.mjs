import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

import { JSDOM } from 'jsdom';
import { build } from 'vite';

import { apps, artworkFiles } from '../playground/src/artwork.ts';
import { browserLicenses } from './browser-licenses.mjs';
import { buildCatalog } from './build-catalog.mjs';
import { catalog, offlineSamples } from './catalog-examples.mjs';
import { execNodeCli } from './portable.mjs';
import { buildReact } from './preview-react.mjs';

assert.ok(
  process.argv[2],
  'Pass the directory created by verify:package --examples.'
);
const examples = resolve(process.argv[2], 'examples');
const kits = process.argv.slice(3);
assert.ok(
  kits.length === 0 || kits.length === 3,
  'Supply all three extra kit archives or omit them.'
);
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
const notices = browserLicenses();
const react = await buildReact(examples, assets, notices);
for (const app of ['html', 'react', 'vue', 'angular', 'solid', 'svelte']) {
  const artwork = await buildCatalog(examples, app, assets, react, notices);
  if (app === 'react') {
    const bodies = [react.entry.code];
    for (const item of react.artwork) {
      const body = item.type === 'chunk' ? item.code : item.source;
      assets.set('adapters/react/' + item.fileName, body);
      bodies.push(body);
    }
    pages.react = preview('./adapters/react/index.html', bodies);
    continue;
  }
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
  if (artwork) {
    const dom = new JSDOM(page);
    const doc = dom.window.document;
    const link = doc.querySelector('link[rel=stylesheet]');
    const script = doc.querySelector('script[type=module]');
    assert.ok(link && script);
    const style = doc.createElement('style');
    style.textContent = readFileSync(
      join(dist, link.getAttribute('href')),
      'utf8'
    );
    assert.doesNotMatch(style.textContent, /<\/style/i);
    link.replaceWith(style);
    script.src = '../../catalog/js/' + artwork.entry.fileName;
    const preload = doc.createElement('link');
    preload.rel = 'modulepreload';
    preload.href = '../../catalog/js/' + artwork.runtime.fileName;
    doc.head.prepend(preload);
    const source = dom.serialize();
    dom.window.close();
    assets.set(prefix + 'index.html', source);
    pages[app] = preview('./' + prefix + 'index.html', [
      source,
      artwork.entry.code,
      artwork.runtime.code
    ]);
    continue;
  }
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
const { renderSample } = await import(
  pathToFileURL(join(examples, 'html/offline.mjs')).href
);
const standaloneStyles = {
  Anchor:
    '#instructions:not(:target){display:none}#instructions:focus{outline:1px dotted currentColor}',
  NumberInput:
    '.kit95-number-input__buttons{display:none}.kit95-number-input__input{appearance:auto}.kit95-number-input__input::-webkit-inner-spin-button,.kit95-number-input__input::-webkit-outer-spin-button{appearance:auto}',
  Tabs: '.kit95-tab-body:target{outline:2px dotted currentColor;outline-offset:-4px}'
};
const dom = new JSDOM();
try {
  for (const sample of catalog) {
    if (!sample.offline) continue;
    const { name, slug } = sample;
    const body = await renderSample(
      dom.window.document,
      sample,
      offlineSamples[name]
    );
    const style = slug === 'date-picker' ? 'date-field' : slug;
    const css = assets.get('catalog/styles/' + style + '.css');
    assert.ok(css && !/<\/style/i.test(css));
    assets.set(
      'catalog/offline/' + slug + '.html',
      `<!doctype html>
<html lang="en" data-kit95-theme="original" data-component="${slug}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="data:,">
  <title>${name} | Kit95</title>
  <style>${css}${standaloneStyles[name] ?? ''}</style>
</head>
<body><main><h1>${name} example</h1><app-root>${body}</app-root></main></body>
</html>`
    );
  }
} finally {
  dom.window.close();
}
const entries = catalog.map(sample => {
  if (!sample.offline) return sample;
  const path = 'catalog/offline/' + sample.slug + '.html';
  return { ...sample, offline: preview('./' + path, [assets.get(path)]) };
});
const offline = entries.filter(entry => entry.offline);
// Serve the original files as plain text in both viewers. The full
// playground can still import raw source directly in a development checkout.
const artworkPages = {};
const sources = new Set(['html/ticket.mjs', 'html/ticket.css']);
for (const app of apps) {
  const files = artworkFiles(app);
  artworkPages[app.id] = { ...pages[app.id], files };
  for (const file of files) sources.add(file);
}
for (const file of sources)
  assets.set(
    'sources/' + file + '.txt',
    readFileSync(join(examples, file), 'utf8')
  );

// Keep the reference independent of React and inline its small module.
const { output } = await build({
  configFile: false,
  define: { __KIT95_ARTWORK__: JSON.stringify(artworkPages) },
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2026',
    rolldownOptions: {
      input: join(import.meta.dirname, '../playground/reference.mjs')
    }
  }
});
const [entry] = output;
assert.ok(
  output.length === 1 && entry.type === 'chunk' && !entry.imports.length
);
const reference = readFileSync(
  join(import.meta.dirname, '../playground/reference.html'),
  'utf8'
)
  .replace('/* %%script%% */', () =>
    entry.code.replaceAll('</script', '<\\/script')
  )
  .replace('%%count%%', String(entries.length))
  .replace('%%static%%', String(offline.length))
  .replace(
    '%%fallback%%',
    offline
      .map(
        ({ name, offline }) => `<li><a href="${offline.url}">${name}</a></li>`
      )
      .join('')
  )
  .replace(
    '%%options%%',
    entries
      .map(({ name, slug, offline }) => {
        const sizes = offline
          ? ` data-gzip="${offline.gzip}" data-br="${offline.br}"`
          : '';
        return `<option value="${slug}"${sizes}>${name}</option>`;
      })
      .join('')
  );
assets.set('reference.html', reference);
assets.set('LICENSES.txt', notices.render());
assets.set(
  '_headers',
  '/catalog/js/*\n  Cache-Control: public, max-age=31536000, immutable\n'
);
await build({
  configFile: join(import.meta.dirname, '../playground/vite.config.mjs'),
  build: {
    target: 'es2026',
    modulePreload: { polyfill: false },
    license: false
  },
  define: {
    __KIT_EXPLORER__: JSON.stringify(kits.length > 0),
    __KIT95_ADAPTERS__: JSON.stringify(pages),
    __KIT95_CATALOG__: JSON.stringify(entries)
  },
  plugins: [
    react.share('../catalog/js/'),
    {
      name: 'packed-adapter-previews',
      transformIndexHtml() {
        return [
          {
            tag: 'link',
            attrs: {
              rel: 'modulepreload',
              href: './catalog/js/' + react.entry.fileName
            }
          }
        ];
      },
      buildStart() {
        for (const [fileName, source] of assets)
          this.emitFile({ type: 'asset', fileName, source });
      }
    }
  ]
});

if (kits.length)
  execNodeCli(
    join(import.meta.dirname, 'build-explorer.mjs'),
    [process.argv[2], ...kits],
    { stdio: 'inherit' }
  );
