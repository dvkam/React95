import assert from 'node:assert/strict';
import { mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

import { build } from 'vite';

import { runChecks } from './run-checks.mjs';
import { STANDALONE_CONTROLS } from './standalone-controls.ts';

// Exercise the adapters that share a DOM mount. Artwork checks the other six.
// React uses its own renderer, covered by check-hydration.mjs.
const examples = resolve(process.argv[2], 'examples');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const samples = {
  Button: { as: 'a', href: '#save', children: 'Save' },
  Anchor: { href: '#help', children: 'Help', referrerPolicy: 'no-referrer' },
  TextInput: { ariaLabel: 'Title' },
  Radio: { name: 'format', label: 'Brief', checked: true },
  Checkbox: { label: 'Publish', indeterminate: true },
  Select: { ariaLabel: 'Paper', options: [{ label: 'A4', value: 'a4' }] },
  MenuList: {
    ariaLabel: 'File',
    inline: true,
    items: [
      { id: 'open', label: 'Open' },
      { id: 'edit', label: 'Edit', as: 'a', href: '#edit', disabled: true },
      { id: 'print', label: 'Print', as: 'button' }
    ]
  },
  Tooltip: { trigger: 'Help', text: 'Press F1' },
  Slider: { ariaLabel: 'Volume', defaultValue: 40 },
  ColorInput: { ariaLabel: 'Ink' },
  DatePicker: { date: '2024-02-29' },
  FileDropField: { accept: ['.pdf'] },
  TransferQueue: {
    items: [{ id: 'a', name: 'Draft.pdf', phase: 'queued', attemptId: 1 }]
  },
  Table: {
    caption: 'Files',
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'size', label: 'Size' }
    ],
    rows: [{ name: { children: 'Draft', colSpan: 2 } }]
  },
  TreeView: {
    ariaLabel: 'Files',
    tree: [
      {
        id: 1,
        label: 'Files',
        items: [{ id: { path: '/draft' }, label: 'Draft' }]
      }
    ]
  },
  Avatar: { children: 'MK' },
  AppBar: { children: 'Tools' },
  Counter: { value: 42 },
  Frame: { children: 'Ready' },
  GroupBox: { label: 'Settings' },
  Handle: {},
  Hourglass: {},
  Monitor: { children: 'Ready' },
  ProgressBar: { ariaLabel: 'Copying', value: 42 },
  ScrollView: {
    scrollLabel: 'Project notes',
    style: { height: 96, width: 220 },
    children: 'Review the print layout. '.repeat(30)
  },
  Separator: {},
  Toolbar: { children: 'Tools' },
  Window: { header: 'Notes', children: 'Ready' }
};
const paths = new Map(
  STANDALONE_CONTROLS.map(control => [
    control.source.split('/')[0],
    control.slug
  ])
);

const manifest = JSON.parse(
  readFileSync(join(examples, '../package.json'), 'utf8')
);
const names = Object.keys(samples).filter(
  name => manifest.exports['./' + paths.get(name) + '/dom']
);
assert.equal(names.length, 28);
const components = [...names, 'SelectNative', 'MenuListItem'];
paths.set('SelectNative', 'select');
paths.set('MenuListItem', 'menu-list');
const fixtures = [...components, 'FullRadio', 'Copies'];

function client(app, root) {
  const prefix = {
    html: 'mount',
    vue: '',
    angular: 'connect',
    svelte: 'attach',
    solid: 'create'
  }[app];
  const imports = components
    .map(
      name =>
        `import {${prefix}${name} as use${name}} from 'kit95/${paths.get(name)}/${app === 'html' ? 'dom' : app}';`
    )
    .join('\n');
  const controls = fixtures.map(name => 'use' + name).join(',');
  const common = `
    import 'kit95/themes/original.css';
    import 'kit95/controls.css';
    const samples = ${JSON.stringify(Object.fromEntries(names.map(name => [name, samples[name]])))};
    const paper = { current: null };
    const size = { current: null };
    const sizes = [{value:'s'}, {value:'m'}, {value:'m', label:'Medium'}];
    samples.SelectNative = { ariaLabel: 'Size', form: 'print', name: 'size', defaultValue: 'm', ref: size };
    window.selects = { paper, size, requests: 0 };
    const tip = { current: null };
    window.menus = { tip, focused: 0 };
    samples.MenuListItem = { as: 'button', children: 'Export', onClick() { window.menus.action = 'export'; } };
    const ink = { current: null };
    const slider = { current: null };
    const calendar = { current: null };
    window.ranges = { ink, slider, calendar };
    const useFullRadio = useRadio;
    const useCopies = useTextInput;
    samples.FullRadio = { name: 'format', label: 'Full', checked: false };
    samples.Copies = { ariaLabel: 'Copies', type: 'number', defaultValue: 4, min: 1, step: 2 };
    const names = Object.keys(samples);
    const note = document.createElement('input');
    note.setAttribute('aria-label', 'Window note');
    const panel = { current: null };
    const resizeRef = { current: null };
    const title = { current: null };
    window.refs = { panel, resizeRef, title };
    window.touches = 0;
    const picker = { current: null };
    window.picker = picker;
    function options(name, state) {
      if (name === 'ColorInput') return {
        ...samples.ColorInput, className: state, name: 'ink', form: 'print', ref: ink,
        defaultValue: '#112233', readOnly: state === 'after'
      };
      if (name === 'Slider') return {
        ...samples.Slider, className: state, ref: slider, form: 'print', name: 'volume',
        as: state === 'before' ? 'div' : 'section', step: 5, tabIndex: 2,
        onChangeCommitted(value) { window.ranges.volume = value; }
      };
      if (name === 'DatePicker') return {
        ...samples.DatePicker, className: state, ref: calendar,
        onAccept(date) { window.ranges.date = date; }
      };
      if (name === 'MenuList') return {
        ...samples.MenuList, className: state,
        onSelect(id) { window.menus.action = id; }
      };
      if (name === 'Tooltip') return {
        ...samples.Tooltip, className: state, ref: tip, enterDelay: 0,
        onFocus() { window.menus.focused++; }
      };
      if (name === 'Select') return {
        ...samples.Select, className: state, ref: paper, open: state === 'after',
        name: 'paper', form: 'print',
        options: [{value:4}, {value:5,disabled:true}, {value:6}].map(option =>
          ({...option,label:'A'+option.value})),
        formatOption(option) {
          const label = document.createElement('strong');
          label.textContent = option.label;
          return label;
        },
        onChange(option, event) { window.selects.changed = [option.value, event.type]; },
        onOpen() { window.selects.requests++; }
      };
      if (name === 'SelectNative') return {
        ...samples.SelectNative, className: state,
        options: state === 'before' ? sizes : [{value:'xs'}, ...sizes]
      };
      if (name === 'FileDropField') return {
        ...samples.FileDropField, className: state, ref: picker, onPick() {}
      };
      if (name === 'TransferQueue') return {
        className: state, browseFocusRef: picker,
        items: state === 'before' ? samples.TransferQueue.items : [],
        onAction(id, action) {
          if (id === 'a' && action === 'remove') window.update('after');
        }
      };
      if (name === 'Table') return {
        ...samples.Table, className: state,
        sort: state === 'after' ? { column: 'name', direction: 'asc' } : null,
        onSort(sort) { window.sort = sort; }
      };
      if (name === 'TreeView') return {
        ...samples.TreeView, className: state,
        onNodeSelect(_, id) { window.selectedPath = id.path; }
      };
      if (name === 'Button') return {
        ...samples.Button, className: state, disabled: state === 'before',
        onTouchStart() { window.touches++; }
      };
      if (name === 'TextInput') return { ...samples.TextInput, className: state, ref: title, multiline: state === 'after' };
      if (name === 'Window') return {
        className: state, ref: panel, resizable: state === 'before', resizeRef,
        header: state === 'before' ? 'Notes' : undefined,
        children: note, style: { width: 240 }
      };
      return {...samples[name], className: state, onPick() {}, onAction() {}};
    }
    const host = document.querySelector('main');
    const bindings = [${controls}];
    function append() { return host.appendChild(document.createElement('div')); }
  `;
  let code;
  switch (app) {
    case 'html':
      code = `
        const instances = bindings.map((mount,i)=>mount(append(),options(names[i],'before')));
        window.update = state=>instances.forEach((c,i)=>c.update(options(names[i],state)));
        window.dispose = ()=>instances.forEach(c=>c.destroy());`;
      break;
    case 'vue':
      code = `
        import {createApp,h,ref} from 'vue';
        const state = ref('before');
        const app = createApp({render:()=>bindings.map((c,i)=>h(c,{options:options(names[i],state.value)}))});
        app.mount(host);
        window.update = next=>state.value=next;
        window.dispose = ()=>app.unmount();`;
      break;
    case 'solid':
      code = `
        import {createRoot,createSignal} from 'solid-js';
        const [state,set] = createSignal('before');
        createRoot(dispose=>{
          bindings.forEach((create,i)=>create(()=>options(names[i],state()))(append()));
          window.dispose = dispose;
        });
        window.update = next=>set(next);`;
      break;
    case 'svelte':
      writeFileSync(
        join(root, 'Fixtures.svelte'),
        `<script>
        ${imports}
        ${common}
        let state = $state('before');
        window.update = next=>state=next;
        </script>
        ${fixtures.map(n => `<div {@attach use${n}(()=>options('${n}',state))}></div>`).join('\n')}`
      );
      return `import {mount,unmount} from 'svelte';
        import Fixtures from './Fixtures.svelte';
        const app = mount(Fixtures,{target:document.querySelector('main')});
        window.dispose = ()=>unmount(app);`;
    case 'angular':
      code = `
        import '@angular/compiler';
        import {Component,ElementRef,signal} from '@angular/core';
        import {bootstrapApplication} from '@angular/platform-browser';
        const state = signal('before');
        class Fixture {
          constructor() {
            bindings.forEach((connect,i)=>{
              const element = new ElementRef(append());
              connect(signal(element),()=>options(names[i],state()));
            });
          }
        }
        Component({selector:'main',template:''})(Fixture);
        const app = await bootstrapApplication(Fixture);
        window.update = next=>state.set(next);
        window.dispose = ()=>app.destroy();`;
      break;
  }
  return imports + '\n' + common + '\n' + code;
}

async function checkFields(page) {
  const full = page.getByRole('radio', { name: 'Full' });
  await full.evaluate(field => field.click());
  assert.equal(await full.isChecked(), false);
  assert.ok(await page.getByRole('radio', { name: 'Brief' }).isChecked());
  const checkbox = page.getByRole('checkbox', { name: 'Publish' });
  await checkbox.evaluate(field => field.click());
  assert.ok(
    await checkbox.evaluate(field => field.indeterminate && field.checked)
  );
  const copies = page.getByRole('spinbutton', { name: 'Copies', exact: true });
  assert.ok(await copies.evaluate(field => field.validity.stepMismatch));
  const help = page.getByRole('link', { name: 'Help', exact: true });
  assert.equal(await help.getAttribute('referrerpolicy'), 'no-referrer');
  assert.equal(await page.locator('a.kit95-button').getAttribute('href'), null);
}

async function checkRanges(page) {
  const leap = page.getByRole('button', {
    name: 'Thursday, February 29, 2024'
  });
  await leap.press('Shift+PageDown');
  const ink = page.getByLabel('Ink', { exact: true });
  await ink.evaluate(node => {
    const field = node;
    field.value = '#445566';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('change'));
  });
  const slider = page.getByRole('slider', { name: 'Volume' });
  await slider.press('ArrowRight');
  assert.equal(await page.evaluate(() => window.ranges.volume), 45);
  await page.evaluate(() => window.update('after'));
  await page.waitForFunction(
    () => window.ranges.slider.current?.localName === 'section'
  );
  assert.ok(
    await slider.evaluate(
      field => field.matches(':focus') && field.tabIndex === 2
    )
  );
  assert.ok(
    await ink.evaluate(
      field => field === window.ranges.ink.current && field.readOnly
    )
  );
  assert.deepEqual(
    await page.evaluate(() => {
      const data = new FormData(window.ranges.ink.current.form);
      return [data.get('ink'), data.get('volume')];
    }),
    ['#445566', '45']
  );
  await page.evaluate(() => window.ranges.ink.current.form.reset());
  assert.equal(await ink.inputValue(), '#112233');
  assert.equal(await slider.inputValue(), '40');
  await page.evaluate(() => window.update('before'));
  await page.waitForFunction(
    () => window.ranges.slider.current?.localName === 'div'
  );
  assert.ok(
    await page
      .getByRole('grid', { name: 'February 2025' })
      .evaluate(grid => window.ranges.calendar.current.contains(grid))
  );
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  assert.equal(await page.evaluate(() => window.ranges.date), '2025-02-28');
}

async function checkMenus(page) {
  const file = page.getByRole('menu', { name: 'File' });
  const item = name => file.getByRole('menuitem', { name });
  assert.equal(await item('Edit').getAttribute('href'), null);
  assert.equal(await file.getAttribute('aria-orientation'), 'horizontal');
  await item('Open').focus();
  await item('Open').dispatchEvent('keydown', { key: 'Enter', keyCode: 229 });
  assert.equal(await page.evaluate(() => window.menus.action), undefined);
  await page.keyboard.press('ArrowRight');
  assert.ok(await item('Print').evaluate(node => node.matches(':focus')));
  const recovered = await file.evaluate(async menu => {
    const rows = Array.from(menu.children);
    menu.replaceChildren();
    await Promise.resolve();
    const held = menu.matches(':focus');
    menu.append(...rows);
    await Promise.resolve();
    return held && rows[0].matches(':focus');
  });
  assert.ok(recovered, 'Menu lost focus while replacing its items');
  await page.keyboard.press('p');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => window.menus.action), 'print');
  await page.getByRole('menuitem', { name: 'Export' }).press('Enter');
  assert.equal(await page.evaluate(() => window.menus.action), 'export');

  await page.locator('.kit95-tooltip-trigger').focus();
  const tip = page.getByRole('tooltip', { name: 'Press F1' });
  await tip.waitFor();
  assert.ok(await tip.evaluate(node => node === window.menus.tip.current));
  assert.equal(await page.evaluate(() => window.menus.focused), 1);
  await page.keyboard.press('Escape');
  await tip.waitFor({ state: 'hidden' });
}

async function checkSelects(page) {
  const size = page.getByRole('combobox', { name: 'Size' });
  await size.selectOption({ index: 2 });
  const paper = page.getByRole('button', { name: 'Paper' });
  await page.evaluate(() => window.selects.paper.current.focus());
  await paper.dispatchEvent('keydown', { key: 'ArrowDown', isComposing: true });
  await paper.dispatchEvent('keydown', { key: 'Enter', keyCode: 229 });
  assert.equal(await page.evaluate(() => window.selects.requests), 0);
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => window.selects.requests), 1);
  assert.equal(await paper.getAttribute('aria-expanded'), 'false');
  await page.evaluate(() => window.update('after'));
  const list = page.getByRole('listbox', { name: 'Paper' });
  await list.waitFor();
  assert.ok(
    await list
      .getByRole('option', { selected: true })
      .evaluate(option => option === document.activeElement)
  );
  const unavailable = list.getByRole('option', { name: 'A5' });
  assert.equal(await unavailable.getAttribute('aria-disabled'), 'true');
  await page.keyboard.press('ArrowDown');
  const next = list.getByRole('option', { name: 'A6' });
  assert.ok(await next.evaluate(option => option === document.activeElement));
  await next.locator('strong').click();
  assert.deepEqual(await page.evaluate(() => window.selects.changed), [
    6,
    'click'
  ]);
  assert.equal(
    await page.evaluate(() => window.selects.paper.current.value),
    '6'
  );
  assert.deepEqual(
    await size.evaluate(field => {
      const index = field.selectedIndex;
      field.form.reset();
      return [
        field === window.selects.size.current,
        index,
        field.selectedIndex
      ];
    }),
    [true, 3, 2]
  );
  await page.evaluate(() => window.update('before'));
  await page.waitForFunction(
    count => document.querySelectorAll('.before').length === count,
    fixtures.length
  );
  assert.equal(await paper.getAttribute('aria-expanded'), 'false');
  assert.equal(
    await page.evaluate(() => window.selects.paper.current.value),
    '4'
  );
}

async function checkData(page) {
  const table = page.getByRole('table', { name: 'Files' });
  assert.equal(await table.getByRole('cell').getAttribute('colspan'), '2');
  const heading = table.getByRole('columnheader', { name: 'Name' });
  await heading.getByRole('button').press('Enter');
  assert.deepEqual(await page.evaluate(() => window.sort), {
    column: 'name',
    direction: 'asc'
  });

  await page.getByRole('treeitem', { name: 'Files' }).press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => window.selectedPath), '/draft');

  const picker = page.locator('input[type=file]');
  await picker.setInputFiles({
    name: 'Draft.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Draft')
  });
  await page.getByRole('button', { name: 'Dismiss Draft.txt' }).press('Enter');
  await picker.and(page.locator(':focus')).waitFor();
  await page.getByRole('button', { name: 'Remove Draft.pdf' }).press('Enter');
  await page.waitForFunction(
    () => document.activeElement === window.picker.current
  );
  assert.equal(await heading.getAttribute('aria-sort'), 'ascending');
  await page.evaluate(() => window.update('before'));
  await page.waitForFunction(
    count => document.querySelectorAll('.before').length === count,
    fixtures.length
  );
}

// Build once per app so all engines exercise identical output.
async function compile(app, root) {
  const directory = join(examples, app);
  writeFileSync(
    join(root, 'index.html'),
    '<!doctype html><link rel="icon" href="data:,"><form id="print"></form><main></main><script type="module" src="./client.js"></script>'
  );
  writeFileSync(join(root, 'client.js'), client(app, root));
  await build({
    root,
    configFile: app === 'svelte' ? join(directory, 'vite.config.ts') : false,
    logLevel: 'error',
    build: { target: 'es2026' }
  });
}

async function check(browser, app, root) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(10000);
  try {
    await page.route('**/*', route => {
      const { pathname } = new URL(route.request().url());
      return route.fulfill({
        path: join(root, 'dist', pathname === '/' ? 'index.html' : pathname)
      });
    });
    await page.goto('http://example.test/');
    await page.waitForFunction(
      count => document.querySelectorAll('.before').length === count,
      fixtures.length
    );
    const notes = page.getByRole('region', { name: 'Project notes' });
    assert.equal(await notes.getAttribute('tabindex'), '0');
    await notes.focus();
    await page.keyboard.press('PageDown');
    await page.waitForFunction(
      () => document.querySelector('.kit95-scrollview-content').scrollTop > 0
    );
    await checkMenus(page);
    await checkSelects(page);
    await checkRanges(page);
    await checkData(page);
    await checkFields(page);
    const input = page.getByRole('textbox', { name: 'Title' });
    await input.fill('draft');
    await input.evaluate(field => field.setSelectionRange(1, 4, 'backward'));
    assert.ok(
      await page.evaluate(() => {
        const { panel, resizeRef } = window.refs;
        return (
          panel.current?.style.width === '240px' &&
          resizeRef.current ===
            panel.current.querySelector('.kit95-window-resize-handle') &&
          resizeRef.current?.isConnected
        );
      })
    );
    await page.evaluate(() => window.update('after'));
    await page.waitForFunction(
      count => document.querySelectorAll('.after').length === count,
      fixtures.length
    );
    assert.equal(await input.inputValue(), 'draft');
    assert.deepEqual(
      await input.evaluate(field => [
        field === document.activeElement,
        field === window.refs.title.current,
        field.localName,
        field.selectionStart,
        field.selectionEnd,
        field.selectionDirection
      ]),
      [true, true, 'textarea', 1, 4, 'backward']
    );
    const save = page.locator('a.kit95-button');
    assert.equal(await save.getAttribute('href'), '#save');
    await save.evaluate(link => link.dispatchEvent(new Event('touchstart')));
    assert.equal(await page.evaluate(() => window.touches), 1);
    assert.equal(
      await page.evaluate(() => window.refs.resizeRef.current),
      null
    );
    const note = page.getByRole('textbox', { name: 'Window note' });
    await note.fill('Draft');
    await note.evaluate(field => field.setSelectionRange(1, 4));
    await page.evaluate(() => window.update('before'));
    await page.waitForFunction(
      () => window.refs.resizeRef.current?.isConnected
    );
    assert.deepEqual(
      await note.evaluate(field => [
        field === document.activeElement,
        field.value,
        field.selectionStart,
        field.selectionEnd
      ]),
      [true, 'Draft', 1, 4]
    );
    await page.evaluate(() => window.dispose());
    await page.waitForFunction(() => !document.querySelector('.before'));
    assert.ok(
      await page.evaluate(() => {
        const { paper, size } = window.selects;
        return !paper.current && !size.current;
      })
    );
    assert.ok(
      await page.evaluate(() => {
        const { ink, slider, calendar } = window.ranges;
        return !ink.current && !slider.current && !calendar.current;
      })
    );
    assert.equal(await page.evaluate(() => window.menus.tip.current), null);
    assert.equal(await page.evaluate(() => window.picker.current), null);
    assert.equal(await page.evaluate(() => window.refs.title.current), null);
    assert.equal(await page.evaluate(() => window.refs.panel.current), null);
    assert.equal(
      await page.evaluate(() => window.refs.resizeRef.current),
      null
    );
    assert.deepEqual(errors, []);
    process.stdout.write(
      app + ' mounted, updated and disposed ' + names.length + ' controls\n'
    );
  } catch (error) {
    throw new Error(
      app +
        ' adapter check failed. ' +
        errors.join('\n') +
        '\n' +
        (await page.locator('main').evaluate(el => el.innerHTML.slice(0, 350))),
      { cause: error }
    );
  } finally {
    await page.close();
  }
}

const browsers = process.argv.includes('--all-browsers')
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
using scratch = new DisposableStack();
const roots = new Map();
for (const app of ['html', 'vue', 'solid', 'svelte', 'angular']) {
  const root = scratch.use(
    mkdtempDisposableSync(join(examples, app, 'adapter-test-'))
  ).path;
  await compile(app, root);
  roots.set(app, root);
}
for (const name of browsers) {
  const browser = await engines[name].launch(
    name === 'chromium'
      ? process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : { channel: 'chrome' }
      : {}
  );
  try {
    process.stdout.write(name + ' ' + browser.version() + '\n');
    await runChecks(roots, ([app, root]) => check(browser, app, root));
  } finally {
    await browser.close();
  }
}
