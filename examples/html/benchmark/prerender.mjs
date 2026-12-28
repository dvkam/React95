import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { serve } from './http.mjs';

export const clients = ['root', 'vue', 'angular', 'solid', 'svelte', 'html'];

async function snapshot(browser, files) {
  const server = await serve(files, 'gzip');
  const page = await browser.newPage();
  try {
    await page.goto(server.url);
    await page.waitForFunction(
      () => performance.getEntriesByName('store-ready').length
    );
    return await page.locator('main').evaluate(main => {
      const list = main.querySelector('[role=tablist]');
      list.inert = true;
      main
        .querySelector('.kit95-number-input__buttons')
        .setAttribute('inert', '');
      for (const input of main.querySelectorAll('input')) {
        input.defaultValue = input.value;
        input.defaultChecked = input.checked;
      }
      return { markup: main.outerHTML, text: main.textContent };
    });
  } finally {
    await page.close();
    server.close();
  }
}

function subset(files, directory, text) {
  const assets = new Map(files);
  for (const [url, contents] of files) {
    if (!url.endsWith('.woff2')) continue;
    const source = join(directory, 'source.woff2');
    const target = join(directory, 'subset.woff2');
    writeFileSync(source, contents);
    execFileSync('pyftsubset', [
      source,
      '--flavor=woff2',
      '--no-hinting',
      '--drop-tables+=FFTM',
      '--text=' + text,
      '--output-file=' + target
    ]);
    assets.set(url, readFileSync(target));
    unlinkSync(source);
    unlinkSync(target);
  }
  return assets;
}

// A static export for this fixed English page. Template, fonts and JS come
// from this build. Never interpolate markup submitted by visitors.
export async function prerender(browser, builds, directory) {
  const stores = { ...builds };
  mkdirSync(directory, { recursive: true });
  const snapshots = new Map();
  for (const name of clients)
    snapshots.set(name, await snapshot(browser, stores[name]));
  const text =
    [...snapshots.values()].map(s => s.text).join('') + '0123456789-+.eE';
  assert.match(text, /^[\x20-\x7e\s]+$/);
  const files = subset(stores.fixed, directory, [...new Set(text)].join(''));
  const [cssPath, cssBuffer] = [...files].find(([url]) => url.endsWith('.css'));
  let css = cssBuffer.toString();
  for (const [url, data] of files) {
    if (url.endsWith('.woff2')) {
      assert.ok(css.includes(url));
      css = css.replaceAll(
        url,
        'data:font/woff2;base64,' + data.toString('base64')
      );
    }
  }
  const link = /<link [^>]*rel="stylesheet"[^>]*>/;
  const template = files.get('/').toString();
  assert.ok(template.match(link)?.[0].includes(cssPath));
  const credit =
    '<!-- MS Sans Serif and Bold by lou, FontStruct 1384746 and 1384862. Subset without hinting, licensed under https://creativecommons.org/licenses/by-sa/3.0/ -->';
  const html = template.replace(
    link,
    () => credit + '<style>' + css + '</style>'
  );
  const [jsPath, js] = [...files].find(([url]) => url.endsWith('.js'));
  for (const [name, { markup }] of snapshots) {
    const page = html.replace('<main></main>', () => markup);
    const output = join(directory, name);
    mkdirSync(join(output, 'assets'), { recursive: true });
    writeFileSync(join(output, 'index.html'), page);
    writeFileSync(join(output, jsPath), js);
    stores[name + '-static'] = new Map([
      ['/', Buffer.from(page)],
      [jsPath, js]
    ]);
  }
  delete stores.fixed;
  return stores;
}
