import assert from 'node:assert/strict';
import { mkdtempDisposableSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { kitOptions, unpackKit } from '../internal/contracts/packed.mjs';

const { examples, values } = kitOptions({
  archive: { type: 'string', multiple: true },
  'no-font': { type: 'boolean' },
  'two-palettes': { type: 'boolean' }
});
assert.ok(values.archive?.length >= 2, 'Pass at least two --archive paths.');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
using temp = mkdtempDisposableSync(join(tmpdir(), 'kit-nesting-'));
const themes = [];
const css = values.archive.map(file => {
  const kit = unpackKit(temp.path, file);
  const root = join(temp.path, 'node_modules', kit, 'dist');
  const read = path => readFileSync(join(root, path + '.css'), 'utf8');
  const all = kit === 'kit95' && !values['two-palettes'];
  const names = all
    ? readdirSync(join(root, 'themes'))
        .filter(name => name.endsWith('.css') && name !== 'all.css')
        .map(name => name.slice(0, -4))
    : ['original', 'highContrast'];
  for (const name of names) themes.push([kit, name]);
  return [
    all
      ? read('themes/all')
      : names.map(name => read('themes/' + name)).join('\n'),
    read('controls'),
    kit === 'kitvista' ? read('glass') : ''
  ].join('\n');
});
const fonts = values['no-font']
  ? ''
  : "[data-kit95-theme] { font-family: 'MS Sans Serif', Arial, sans-serif; }";

function compare(themes) {
  const host = document.querySelector('main');
  const keys = [
    'color',
    'backgroundColor',
    'backgroundImage',
    'borderTopColor',
    'borderTopLeftRadius',
    'boxShadow',
    'fontFamily',
    'fontSize',
    'fontWeight',
    'height',
    'width',
    'backdropFilter',
    'outlineColor',
    'textShadow',
    'minHeight',
    'lineHeight'
  ];
  const sample = (
    kit,
    name
  ) => `<article style="width:420px" data-${kit}-theme="${name}">
  <div class="${kit}-window" style="width:100%">
    <div class="${kit}-window-header">Paper size<button class="${kit}-button ${kit}-window-close">×</button></div>
    <div class="${kit}-window-content">
      <button class="${kit}-button" data-primary>Apply</button>
      <button class="${kit}-tab" aria-selected="true">Paper</button>
      <div class="${kit}-text-input"><input type="text" class="${kit}-text-input__field"></div>
      <fieldset class="${kit}-groupbox"><legend>Copies</legend>
        <label class="${kit}-checkbox"><input type="checkbox"/><span class="${kit}-checkbox__box"></span><span class="${kit}-checkbox__label">Print</span></label>
      </fieldset>
    </div>
  </div>
 </article>`;
  const measure = () =>
    [...host.querySelectorAll('article *')].map(e => {
      const style = getComputedStyle(e);
      return keys.map(k => style[k]);
    });
  let pairs = 0;
  const children = themes.map(([kit, name]) => sample(kit, name)).join('');
  host.innerHTML = children;
  const baseline = measure();
  for (const [kit, name] of themes) {
    host.innerHTML = `<section data-${kit}-theme="${name}" data-kitvista-glass="true">
     <div class="${kit}-window"><div class="${kit}-window-header">Test</div>
       <div class="${kit}-window-content"><div class="${kit}-tab-body">${children}</div></div>
     </div></section>`;
    const nested = measure();
    for (let i = 0; i < baseline.length; i++)
      for (let j = 0; j < keys.length; j++) {
        if (nested[i][j] !== baseline[i][j]) {
          const node = host.querySelectorAll('article *')[i];
          throw new Error(
            [
              kit,
              name,
              node.className,
              keys[j],
              baseline[i][j],
              nested[i][j]
            ].join(' | ')
          );
        }
      }
    pairs += themes.length;
  }
  return pairs;
}

for (const engine of values['all-browsers']
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium']) {
  const browser = await engines[engine].launch(
    engine === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    for (const order of ['normal', 'reverse']) {
      const styles = order === 'normal' ? css : [...css].reverse();
      await page.setContent(
        `<!doctype html><meta charset="utf-8"><style>${styles.join('\n')}${fonts}</style><main></main>`
      );
      const pairs = await page.evaluate(compare, themes);
      assert.equal(pairs, themes.length ** 2);
      process.stdout.write(
        `${engine} ${order} ${pairs} nested theme pairs passed\n`
      );
    }
  } finally {
    await browser.close();
  }
}
