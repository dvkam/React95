import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdtempDisposableSync,
  readFileSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { build, preprocessCSS, resolveConfig } from 'vite';

import { paper } from '../internal/contracts/fixtures/settings.ts';
import { unpackKit } from '../internal/contracts/packed.mjs';
import { STANDALONE_CONTROLS } from './standalone-controls.ts';

const {
  values,
  positionals: [directory, ...archives]
} = parseArgs({
  allowPositionals: true,
  options: { 'all-browsers': { type: 'boolean' } }
});
assert.ok(
  directory && archives.length > 1,
  'Pass the verify:package output directory and at least two kit tarballs.'
);
const engines = createRequire(resolve(directory, 'examples/html/package.json'))(
  'playwright-core'
);
using temp = mkdtempDisposableSync(join(tmpdir(), 'kit-styles-'));
const root = temp.path;
const kits = archives.map(archive => unpackKit(root, archive));
const entry = join(root, 'client.js');
const local = createRequire(entry);
const config = await resolveConfig({ root, configFile: false }, 'build');
const families = STANDALONE_CONTROLS.map(({ slug, smokeCheck }) => ({
  slug,
  component: slug === 'tabs' ? 'Tabs' : smokeCheck.component,
  props: smokeCheck.props,
  children: smokeCheck.children
}));

async function styles(kit) {
  async function read(name) {
    const file = local.resolve(kit + '/' + name + '.css');
    const css = readFileSync(file, 'utf8');
    // Kit95 uses relative imports for controls inside another family.
    return css.includes('@import')
      ? (await preprocessCSS(css, file, config)).code
      : css;
  }
  const parts = {};
  for (const { slug } of families) parts[slug] = await read(slug);
  return {
    kit,
    parts,
    controls: await read('controls'),
    theme:
      (await read('themes/original')) +
      '\n' +
      (await read('themes/highContrast'))
  };
}

copyFileSync(
  new URL('./parity-samples.mjs', import.meta.url),
  join(root, 'parity-samples.mjs')
);
writeFileSync(
  entry,
  `
  import {sample} from './parity-samples.mjs';
  const families=${JSON.stringify(families)};
  function mount(kit, views, nativeSelect) {
    const root=document.querySelector('main').appendChild(document.createElement('article'));
    const popup=document.body.appendChild(document.createElement('aside'));
    for (const node of [root, popup]) node.dataset.kit=kit;
    views.forEach((mount,i)=>{
      const family=families[i];
      const options=sample(family);
      // Mimic an app-owned portal with its own theme outside the main tree.
      const parent=family.slug==='menu-list'?popup:root;
      const slot=parent.appendChild(document.createElement('section'));
      slot.dataset.family=family.slug;
      if(family.slug==='select') options.open=true;
      if(family.slug==='window') options.header='Print';
      mount(slot,options);
      if(family.slug==='color-input'||family.slug==='select') {
        for(const settings of [{variant:'flat'},{disabled:true}])
          mount(slot,{...options,...(family.slug==='select'?{open:false}:{}),...settings});
      }
      if(family.slug==='select') {
        const paper=${JSON.stringify(paper)};
        nativeSelect(slot,paper);
        nativeSelect(slot,{...paper,variant:'flat'});
        nativeSelect(slot,{...paper,disabled:true});
      }
      if(family.slug==='slider') {
        mount(slot,{...options,orientation:'vertical'});
        mount(slot,{...options,marks:[{value:25,label:'Low'}]});
      }
      if(family.slug==='button') mount(slot,{children:'Small',size:'sm'});
    });
  }
  ${kits
    .map(
      kit => `
    ${families.map(({ slug, component }) => `import {mount${component} as ${kit}${component}} from '${kit}/${slug}/dom';`).join('\n')}
    import {mountSelectNative as ${kit}Native} from '${kit}/select/dom';
    mount('${kit}',[${families.map(({ component }) => kit + component).join(',')}], ${kit}Native);
  `
    )
    .join('\n')}
`
);
const [{ output }] = await build({
  root,
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2026',
    lib: { entry, formats: ['iife'], name: 'Styles' }
  }
});
const css = await Promise.all(kits.map(styles));

// The comparison control embeds its own horizontal track. Measure it too.
function checkSliders(kit) {
  const sliders = document.querySelectorAll('.' + kit + '-slider');
  if (sliders.length < 4) throw new Error(kit + ' missing sliders');
  for (const slider of sliders) {
    const vertical = slider.dataset.orientation === 'vertical';
    const track = slider
      .querySelector('.' + kit + '-slider-groove')
      .getBoundingClientRect();
    const thumb = slider
      .querySelector('.' + kit + '-slider-thumb')
      .getBoundingClientRect();
    const center = rect =>
      vertical ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
    const label = kit + ' ' + slider.closest('[data-family]').dataset.family;
    if (
      !thumb.width ||
      !track.height ||
      Math.abs(center(thumb) - center(track)) > 0.5
    )
      throw new Error(label + ' thumb off the track');
    const style = getComputedStyle(slider);
    const space = parseFloat(vertical ? style.marginRight : style.marginBottom);
    if (slider.hasAttribute('data-marks') ? space <= 0 : space !== 0)
      throw new Error(label + ' reserved ' + space + 'px for marks');
  }
}

// Run all comparisons in the same frame and measure each part inside its own slot.
function compare({ css, theme }) {
  const failures = [];
  const properties = (
    'display position boxSizing width height minWidth minHeight maxWidth maxHeight ' +
    'margin padding borderTop borderRight borderBottom borderLeft borderRadius ' +
    'outline outlineOffset boxShadow color backgroundColor backgroundImage backgroundSize ' +
    'fontFamily fontSize fontWeight lineHeight textAlign textDecoration opacity ' +
    'transform clipPath overflow cursor userSelect alignItems justifyContent zIndex content'
  ).split(' ');
  function snapshot(slot) {
    const data = [];
    function capture(node, pseudo) {
      const style = getComputedStyle(node, pseudo);
      if (pseudo && style.content === 'none') return;
      const tag = (node.className || node.localName) + (pseudo ?? '');
      data.push([tag, ...properties.map(key => style[key])]);
    }
    function subtree() {
      for (const node of slot.querySelectorAll('*')) {
        data.push(['position', node.offsetLeft, node.offsetTop]);
        capture(node);
        capture(node, '::before');
        capture(node, '::after');
      }
    }
    subtree();
    const family = slot.dataset.family;
    const selectors =
      family === 'select'
        ? ['[role=combobox]', 'select']
        : family === 'color-input'
          ? ['input[type=color]']
          : [
              ':is(button, input:not([type=hidden]), textarea, select, [tabindex], a[href]):not([hidden], :disabled, [tabindex="-1"])'
            ];
    for (const selector of selectors) {
      const field = slot.querySelector(selector);
      const required = family === 'select' || family === 'color-input';
      if (!required && !field?.getClientRects().length) continue;
      if (!field) throw new Error('Missing ' + selector + ' for ' + family);
      field.focus({ preventScroll: true });
      if (
        !slot.contains(document.activeElement) ||
        (required && field !== document.activeElement)
      )
        throw new Error('Cannot focus ' + selector + ' in ' + family);
      // ColorInput paints focus on a sibling pseudo-element. Select
      // changes its trigger content when the combobox receives focus.
      subtree();
      document.activeElement.blur();
    }
    return data;
  }
  function check(name, slot, expected) {
    const current = snapshot(slot);
    for (const [index, row] of expected.entries()) {
      const changed = row.findIndex(
        (value, i) => value !== current[index]?.[i]
      );
      if (changed >= 0) {
        failures.push([
          name,
          slot.dataset.family ?? 'native',
          row[0],
          row[0] === 'position'
            ? 'offset'
            : (properties[changed - 1] ?? 'part'),
          String(row[changed]).slice(0, 100),
          String(current[index]?.[changed]).slice(0, 100)
        ]);
        return;
      }
    }
    if (current.length !== expected.length)
      failures.push([
        name,
        slot.dataset.family ?? 'native',
        'part count',
        expected.length,
        current.length
      ]);
  }
  function sheet(text) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(text);
    return sheet;
  }
  document.adoptedStyleSheets = [];
  document.activeElement.blur();
  const probe = document.getElementById('native');
  const untouched = snapshot(probe);
  const loaded = css.map(({ kit, parts, theme: palette, controls }) => {
    const scopes = document.querySelectorAll('[data-kit="' + kit + '"]');
    for (const scope of scopes)
      scope.setAttribute('data-' + kit + '-theme', theme);
    const slots = Array.from(
      document.querySelectorAll('[data-kit="' + kit + '"] section[data-family]')
    );
    if (slots.length !== Object.keys(parts).length)
      throw new Error(kit + ' family count');
    const tokens = sheet(palette);
    const all = sheet(controls);
    document.adoptedStyleSheets = [tokens, all];
    for (const scope of scopes) {
      if (
        !getComputedStyle(scope)
          .getPropertyValue('--' + kit + '-material')
          .trim()
      )
        throw new Error(kit + ' missing ' + theme + ' palette');
    }
    const expected = slots.map(snapshot);
    document.adoptedStyleSheets = [];
    slots.forEach((slot, i) => {
      if (JSON.stringify(snapshot(slot)) === JSON.stringify(expected[i]))
        throw new Error(kit + ' has no style for ' + slot.dataset.family);
    });
    const individual = slots.map((slot, i) => {
      const slug = slot.dataset.family;
      if (!slot.querySelector('[class*="' + kit + '-"]'))
        throw new Error(kit + ' missing ' + slug);
      const part = sheet(parts[slug]);
      document.adoptedStyleSheets = [tokens, part];
      check(kit + ' alone', slot, expected[i]);
      return part;
    });
    return { kit, slots, expected, tokens, all: [all], individual };
  });
  const ids = Array.from(document.querySelectorAll('[id]'), node => node.id);
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate IDs');
  // A local theme must win over the opposite palette higher in the tree.
  for (const { kit } of loaded)
    document.body.setAttribute(
      'data-' + kit + '-theme',
      theme === 'original' ? 'highContrast' : 'original'
    );
  for (const kind of ['all', 'individual']) {
    const sheets = loaded.flatMap(item => [item.tokens, ...item[kind]]);
    for (const order of ['forward', 'reverse']) {
      document.adoptedStyleSheets =
        order === 'forward' ? sheets : sheets.toReversed();
      const label = kind + ' ' + order;
      check(label, probe, untouched);
      for (const { kit, slots, expected } of loaded) {
        slots.forEach((slot, i) => check(kit + ' ' + label, slot, expected[i]));
        const trigger = document.querySelector(
          '[data-kit="' + kit + '"] section[data-family=select] [role=combobox]'
        );
        const menu = document.getElementById(
          trigger.getAttribute('aria-controls')
        );
        if (!menu || menu.closest('[data-kit]').dataset.kit !== kit)
          throw new Error(kit + ' lost its menu');
      }
    }
  }
  return failures;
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
    for (const [theme, hasTouch] of [
      ['original', false],
      ['highContrast', false],
      ['original', true],
      ['highContrast', true]
    ]) {
      const page = await browser.newPage({ reducedMotion: 'reduce', hasTouch });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.setContent(`<!doctype html><style>
      section{display:flow-root;position:relative;padding:8px;width:460px}
      *,*::before,*::after{transition:none!important;animation:none!important}
    </style>
    <div id="native"><h2>Native</h2><button>Print</button><input type="number"><a href="#">Link</a></div>
    <main></main>`);
      await page.addScriptTag({
        content: output.find(item => item.isEntry).code
      });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(img => img.decode()));
      });
      assert.deepEqual(errors, []);
      await page.keyboard.press('Tab');
      const failures = await page.evaluate(compare, { css, theme });
      assert.deepEqual(errors, []);
      assert.equal(
        failures.length,
        0,
        engine +
          ' ' +
          theme +
          ' style differences against controls.css\n' +
          failures
            .slice(0, 8)
            .map(
              ([test, family, part, key, expected, actual]) =>
                `${test} ${family} ${part} ${key} expected ${expected} got ${actual}`
            )
            .join('\n')
      );
      for (const kit of kits) await page.evaluate(checkSliders, kit);
      console.log(
        engine,
        theme,
        hasTouch ? 'touch' : 'desktop',
        kits.length * families.length,
        'families matched alone and in both orders'
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
