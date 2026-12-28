import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'vite';

import { checkTabLinks, tabFixture } from './tabs-enhancement.mjs';

const examples = resolve(process.argv[2], 'examples');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
/** @type {[string, Record<string, unknown>][]} */
const fields = [
  ['TextInput', { name: 'notes', multiline: true, defaultValue: 'Saved' }],
  ['TextInput', { name: 'file', type: 'file' }],
  ['Checkbox', { name: 'publish', label: 'Publish', defaultChecked: true }],
  [
    'Radio',
    { name: 'format', label: 'Brief', value: 'brief', defaultChecked: true }
  ],
  ['Radio', { name: 'format', label: 'Full', value: 'full' }],
  ['Button', { type: 'button', children: 'Save' }],
  ['Anchor', { href: '#help', children: 'Help' }],
  ['TextInput', { name: 'subject', defaultValue: 'Initial' }],
  ['TextInput', { name: 'fixed-quantity', type: 'number', value: '' }],
  [
    'SelectNative',
    {
      name: 'size',
      defaultValue: 's',
      options: [
        { value: 's', label: 'Small' },
        { value: 'm', label: 'Medium' },
        { value: 'm', label: 'Second medium' }
      ]
    }
  ],
  ['ColorInput', { name: 'ink', defaultValue: '#112233' }],
  ['Slider', { name: 'level', min: 10, max: 90, step: 5, defaultValue: 20 }],
  [
    'NumberInput',
    {
      name: 'copies',
      'aria-label': 'Copies',
      min: 2,
      max: 20,
      step: 2,
      defaultValue: 4
    }
  ],
  [
    'SelectNative',
    {
      name: 'paper',
      'aria-label': 'Paper',
      multiple: true,
      size: 5,
      required: true,
      defaultValue: ['a5', 'legal', 'letter', 'draft'],
      options: [
        { value: 'letter', label: 'Letter' },
        {
          label: 'ISO',
          options: [
            { value: 'a4', label: 'A4' },
            { value: 'a5', label: 'A5' }
          ]
        },
        { value: 'legal', label: 'Legal', disabled: true },
        {
          label: 'Other',
          disabled: true,
          options: [{ value: 'draft', label: 'Draft' }]
        }
      ]
    }
  ]
];

function controls(app) {
  const prefix = {
    react: '',
    html: 'mount',
    vue: '',
    solid: 'create',
    svelte: 'attach',
    angular: 'connect'
  }[app];
  const imports = Array.from(new Set(fields.map(([name]) => name)), name => {
    const slug =
      name === 'SelectNative'
        ? 'select'
        : name
            .replace(/[a-z][A-Z]/g, match => match[0] + '-' + match[1])
            .toLowerCase();
    if (name === 'NumberInput' && app === 'solid')
      return "import { createNumberInputRef as NumberInput } from 'kit95/number-input/solid';";
    if (name === 'NumberInput' && app === 'svelte')
      return "import { attachNumberInput as NumberInput } from 'kit95/number-input/svelte/attachment';";
    const path =
      app === 'react' ? slug : slug + '/' + (app === 'html' ? 'dom' : app);
    return `import { ${prefix}${name} as ${name} } from 'kit95/${path}';`;
  });
  return (
    imports.join('\n') +
    `
    const controls=[${fields.map(([name]) => name).join(',')}];
    const fields=${JSON.stringify(fields)};
  `
  );
}

async function server(app, source) {
  const root = mkdtempSync(join(examples, app, 'server-'));
  try {
    const path = join(root, 'render.mjs');
    writeFileSync(path, source);
    return (await import(pathToFileURL(path).href)).html;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const nativeHTML = await server(
  'html',
  `
  import * as fields from 'kit95/fields/server';
  const controls = ${JSON.stringify(fields)};
  export const html = '<form>' + controls.map(([name, options]) =>
    '<div>' + fields['render' + name](options) + '</div>').join('') + '</form>';
`
);

const choiceHTML = await server(
  'html',
  `
  import { readFileSync } from 'node:fs';
  import { renderRadio, renderCheckbox } from 'kit95/fields/server';
  const css = ['kit95/radio.css', 'kit95/checkbox.css'].map(path =>
    readFileSync(new URL(import.meta.resolve(path)), 'utf8')).join('');
  export const html = '<!doctype html><style>' + css + '</style>' +
    renderRadio({ name: 'paper', defaultChecked: true }) +
    renderRadio({ name: 'paper' }) +
    renderCheckbox({ indeterminate: true });
`
);

const reactHTML = await server(
  'react',
  controls('react') +
    `
  import { createElement as h } from 'react';
  import { renderToString } from 'react-dom/server';
  export const html = renderToString(h('form',null,...controls.map((control,i)=>
    h('div',null,h(control,fields[i][1])))));
`
);

// Vue owns the hosts and renders the same static slot on the server and client.
const vueApp =
  controls('vue') +
  `
  import {createSSRApp,h,ref,nextTick} from 'vue';
  const subject = ref('Initial');
  function fallback([name,p]) {
    if(name==='Button')return h('button',{class:'kit95-button',type:p.type},p.children);
    if(name==='Anchor')return h('a',{class:'kit95-anchor',href:p.href},p.children);
    if(name==='TextInput')return h('div',{class:'kit95-text-input kit95-scrollview'},[
      p.multiline ? h('textarea',{name:p.name,class:'kit95-text-input__field'},p.defaultValue)
        : h('input',{name:p.name,class:'kit95-text-input__field',type:p.type??'text',value:p.name==='subject'?subject.value:p.defaultValue})
    ]);
    function row(item) {
      if(item.options) return h('optgroup',{label:item.label,disabled:item.disabled},item.options.map(row));
      const selected=p.multiple?p.defaultValue.includes(item.value):item.value===p.defaultValue;
      return h('option',{value:item.value,disabled:item.disabled,selected},item.label);
    }
    if(name==='SelectNative')return h('div',{class:'kit95-select','data-native':''},[
      h('div',{class:'kit95-select__trigger'},[
        h('select',{name:p.name,'aria-label':p['aria-label'],size:p.size,multiple:p.multiple,
          required:p.required,class:'kit95-select__native'},p.options.map(row)),
        h('div',{class:'kit95-button kit95-select__button'},[h('span',{class:'kit95-select__icon'})])
      ])
    ]);
    if(name==='ColorInput')return h('div',{class:'kit95-button kit95-color-input'},[
      h('input',{type:'color',class:'kit95-color-input__input',name:p.name,value:p.defaultValue}),
      h('div',{class:'kit95-color-input__preview'}),
      h('div',{class:'kit95-separator'}),
      h('span',{class:'kit95-color-input__chevron'})
    ]);
    if(name==='Slider')return h('div',{class:'kit95-slider','data-step':p.step},[
      h('input',{type:'range',class:'kit95-slider-input',name:p.name,min:p.min,max:p.max,step:'any',value:p.defaultValue}),
      h('span',{class:'kit95-slider-groove'}),
      h('span',{class:'kit95-slider-thumb'})
    ]);
    const type=name.toLowerCase();
    const prefix=type==='radio'?'kit95-switch':'kit95-checkbox';
    return h('label',{class:prefix+' kit95-'+type},[
      h('input',{type,name:p.name,value:p.value,checked:p.defaultChecked,class:prefix+'__input'}),
      h('span',{class:'kit95-'+type+'__box',role:'presentation'}),
      h('span',{class:prefix+'__label'},p.label)
    ]);
  }
  const app=createSSRApp({render:()=>h('form',null,controls.map((control,i)=>{
    const props=options(i);
    if(control===NumberInput)
      return h('div',null,[h(control,{...fields[i][1],hydrate:true,inputRef:props.ref,onChange:props.onChange})]);
    return h(control,{options:props},{default:()=>fallback(fields[i])});
  }))});
`;
const vueHTML = await server(
  'vue',
  vueApp +
    `
  import {renderToString} from 'vue/server-renderer';
  function options(i){return {...fields[i][1],hydrate:true};}
  export const html=await renderToString(app);
`
);

function client(app, root) {
  const common =
    (app === 'vue' ? vueApp : controls(app)) +
    `
    const hosts=document.querySelector('form').children;
    window.refs=controls.map(()=>null);
    window.edits=0;
    window.textCommits=[];
    window.actions=0;
    window.steps=[];
    window.choices=[];
    window.toggleEvents=[];
    function options(i) {
      const [name,props]=fields[i];
      return {hydrate:true,...(props.multiple && {multiple:true}),
        ...(props.name==='fixed-quantity' && {value:props.value}),
        ref(node){window.refs[i]=node;},
        onInput(value,event){
          if(name==='TextInput')window.edits++;
          if(props.multiple)window.choices.push([event.type,value.map(option=>option.value)]);
          if(name==='Checkbox'||name==='Radio')window.toggleEvents.push([name,event.type,value]);
        },
        onChange(value,event){
          if(name==='NumberInput')window.steps.push(value);
          if(props.name==='notes')window.textCommits.push(value);
          if(props.multiple)window.choices.push([event.type,value.map(option=>option.value)]);
          if(name==='Checkbox'||name==='Radio')window.toggleEvents.push([name,event.type,value]);
        },
        onClick(event){if (i===5||i===6) {event.preventDefault(); window.actions++;}}
      };
    }
  `;
  if (app === 'vue')
    return (
      common +
      `
    app.mount('main');
    subject.value='Updated slot';
    await nextTick();
    window.dispose=()=>app.unmount();
  `
    );
  if (app === 'html')
    return (
      common +
      `
    const mounts=controls.map((mount,i)=>mount(hosts[i],options(i)));
    window.dispose=()=>mounts.forEach(control=>control.destroy());
  `
    );
  if (app === 'solid')
    return (
      common +
      `
    import {createRoot} from 'solid-js';
    createRoot(dispose=>{
      controls.forEach((create,i)=>create(()=>options(i))(hosts[i]));
      window.dispose=dispose;
    });
  `
    );
  if (app === 'angular')
    return (
      common +
      `
    import '@angular/compiler';
    import {Component,ElementRef,signal} from '@angular/core';
    import {bootstrapApplication} from '@angular/platform-browser';
    class Fixture {
      constructor(){
        controls.forEach((connect,i)=>connect(signal(new ElementRef(hosts[i])),()=>options(i)));
      }
    }
    Component({selector:'aside',template:''})(Fixture);
    const app=await bootstrapApplication(Fixture);
    window.dispose=()=>app.destroy();
  `
    );
  writeFileSync(
    join(root, 'Fixture.svelte'),
    `<script>
    ${common}
    import {onMount} from 'svelte';
    onMount(()=>controls.forEach((attach,i)=>attach(()=>options(i))(hosts[i])));
  </script>`
  );
  return `
    import {mount,unmount} from 'svelte';
    import Fixture from './Fixture.svelte';
    const app=mount(Fixture,{target:document.querySelector('aside')});
    window.dispose=()=>unmount(app);
  `;
}

async function fixture(app) {
  const directory = join(examples, app);
  const root = mkdtempSync(join(directory, 'enhance-'));
  try {
    const entry = join(root, 'client.mjs');
    const styles =
      app === 'html'
        ? "import 'kit95/color-input.css'; import 'kit95/slider.css'; import 'kit95/number-input.css'; import 'kit95/select.css';"
        : '';
    writeFileSync(entry, styles + client(app, root));
    const [{ output }] = await build({
      root,
      logLevel: 'error',
      define: { 'process.env.NODE_ENV': JSON.stringify('production') },
      configFile: app === 'svelte' ? join(directory, 'vite.config.ts') : false,
      build: { target: 'es2026', write: false, lib: { entry, formats: ['es'] } }
    });
    const asset = output.find(item => item.type === 'chunk' && item.isEntry);
    assert.ok(asset);
    return {
      app,
      html: app === 'vue' ? vueHTML : reactHTML,
      script: asset.code,
      css: output.find(
        item => item.type === 'asset' && item.fileName.endsWith('.css')
      )?.source
    };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

async function previews(page, native) {
  const values = await page.evaluate(() =>
    ['input[type=color]', 'input[type=range]'].map(selector => {
      const field = document.querySelector(selector);
      const styled = field.parentElement.querySelector(
        '.kit95-color-input__preview,.kit95-slider-thumb'
      );
      return [
        getComputedStyle(field).opacity,
        getComputedStyle(styled).visibility
      ];
    })
  );
  for (const pair of values)
    assert.deepEqual(pair, native ? ['1', 'hidden'] : ['0', 'visible']);
}

function submitted(field) {
  return new FormData(field.form).getAll(field.name);
}

async function checkNative(browser, css) {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.setContent(
      '<!doctype html><style>' +
        css +
        '</style>' +
        nativeHTML.replace(
          '</form>',
          '<button type="reset">Reset</button></form>'
        )
    );
    const range = page.locator('[name=level]');
    const ink = page.locator('[name=ink]');
    const paper = page.getByRole('listbox', { name: 'Paper' });
    assert.deepEqual(await paper.evaluate(submitted), ['letter', 'a5']);
    assert.ok(
      await paper.evaluate(
        field =>
          field.offsetHeight > 36 && !field.nextElementSibling.offsetWidth
      )
    );
    await paper.press('Home');
    await paper.press('ArrowDown');
    await paper.press('Shift+ArrowDown');
    assert.deepEqual(await paper.evaluate(submitted), ['a4', 'a5']);
    await paper.selectOption([]);
    assert.equal(
      await paper.evaluate(field => field.validity.valueMissing),
      true
    );
    await paper.selectOption('a4');
    assert.deepEqual(await paper.evaluate(submitted), ['a4']);
    await previews(page, true);
    assert.equal(await range.getAttribute('aria-valuenow'), null);
    await range.press('ArrowRight');
    assert.ok(Number(await range.inputValue()) > 20);
    await range.press('End');
    assert.equal(await range.inputValue(), '90');
    await ink.fill('#445566');
    assert.equal(await ink.inputValue(), '#445566');
    const copies = page.getByRole('spinbutton', { name: 'Copies' });
    assert.equal(
      await page.locator('[data-number-input-action]:disabled').count(),
      2
    );
    await copies.fill('6');
    assert.equal(await copies.inputValue(), '6');
    await page.getByRole('button', { name: 'Reset' }).click();
    assert.equal(await range.inputValue(), '20');
    assert.equal(await copies.inputValue(), '4');
    assert.equal(await ink.inputValue(), '#112233');
    assert.deepEqual(await paper.evaluate(submitted), ['letter', 'a5']);

    // Browsers can drop fills and gradients in both modes.
    await page.setContent(choiceHTML);
    for (const mode of [
      { media: 'print' },
      { media: 'screen', forcedColors: 'active' }
    ]) {
      await page.emulateMedia(mode);
      const marks = await page
        .locator('.kit95-radio__box, .kit95-checkbox__box')
        .evaluateAll(boxes =>
          boxes.map(box => getComputedStyle(box, '::after').borderTopWidth)
        );
      assert.deepEqual(marks, ['3px', '0px', '3px']);
    }
  } finally {
    await page.close();
  }
}

async function checkNumericDraft(browser, { script }) {
  const page = await browser.newPage();
  try {
    await page.setContent('<main>' + nativeHTML + '</main>');
    const copies = page.locator('[name=copies]');
    await copies.fill('1');
    await copies.press('e');
    assert.ok(await copies.evaluate(input => input.validity.badInput));
    await page.addScriptTag({ type: 'module', content: script });
    await page.waitForFunction(
      () => window.dispose && window.refs.every(Boolean)
    );
    assert.ok(
      await copies.evaluate(
        input => input === document.activeElement && input.validity.badInput
      )
    );
    await page.keyboard.press('1');
    assert.equal(await copies.evaluate(input => input.valueAsNumber), 10);
    await page.evaluate(() => window.dispose());
  } finally {
    await page.close();
  }
}

async function check(browser, { app, html, script, css }) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.setDefaultTimeout(5000);
  try {
    await page.setContent(
      '<!doctype html><style>' +
        css +
        '</style><main>' +
        html +
        '</main><aside></aside>'
    );
    const notes = page.locator('textarea');
    await page.locator('[type="file"]').setInputFiles({
      name: 'proof.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Draft')
    });
    await page.getByRole('checkbox').uncheck();
    await page.getByRole('radio', { name: 'Full' }).check();
    const quantity = page.locator('[name=fixed-quantity]');
    await quantity.press('-');
    assert.ok(await quantity.evaluate(input => input.validity.badInput));
    const subject = page.locator('[name=subject]');
    const size = page.locator('[name=size]');
    const paper = page.getByRole('listbox', { name: 'Paper' });
    await paper.selectOption(['a5', 'a4']);
    const ink = page.locator('[type=color]');
    const level = page.locator('[type=range]');
    await subject.fill('Earlier edit');
    await subject.evaluate(node => node.setSelectionRange(1, 5, 'backward'));
    await size.selectOption({ index: 2 });
    await ink.fill('#445566');
    await level.fill('35');
    const copies = page.getByRole('spinbutton', { name: 'Copies' });
    await copies.fill('8');
    await notes.fill('Draft in progress');
    await notes.evaluate(field => {
      field.setSelectionRange(2, 7, 'backward');
      window.original = [
        ...field.form.querySelectorAll(
          'textarea,input,button:not([data-number-input-action]),a,select'
        )
      ];
    });
    await page.addScriptTag({ type: 'module', content: script });
    await page.waitForFunction(
      () => window.dispose && window.refs.every(Boolean)
    );
    assert.deepEqual(
      await page.evaluate(() => {
        const [input] = window.original;
        const data = new FormData(input.form);
        return [
          window.original.every(
            (node, i) =>
              node.isConnected &&
              (node.type === 'range' ? node.parentElement : node) ===
                window.refs[i]
          ),
          input === document.activeElement,
          input.selectionStart,
          input.selectionEnd,
          input.selectionDirection,
          data.getAll('notes'),
          data.get('file').name,
          data.has('publish'),
          data.getAll('format'),
          data.getAll('subject'),
          input.form.elements.namedItem('subject').selectionStart,
          input.form.elements.namedItem('subject').selectionEnd,
          data.getAll('size'),
          input.form.querySelector('select').selectedIndex,
          data.getAll('ink'),
          data.getAll('level'),
          data.getAll('copies'),
          window.steps,
          window.edits
        ];
      }),
      [
        true,
        true,
        2,
        7,
        'backward',
        ['Draft in progress'],
        'proof.txt',
        false,
        ['full'],
        ['Earlier edit'],
        1,
        5,
        ['m'],
        2,
        ['#445566'],
        ['35'],
        ['8'],
        [],
        0
      ]
    );
    assert.equal(await quantity.inputValue(), '');
    assert.ok(await quantity.evaluate(input => input.validity.valid));
    await previews(page, false);
    assert.deepEqual(await paper.evaluate(submitted), ['a4', 'a5']);
    assert.deepEqual(await page.evaluate(() => window.choices), []);
    await paper.selectOption(['letter', 'a4']);
    await paper.selectOption([]);
    assert.deepEqual(await page.evaluate(() => window.choices), [
      ['input', ['letter', 'a4']],
      ['change', ['letter', 'a4']],
      ['input', []],
      ['change', []]
    ]);
    await level.press('ArrowRight');
    assert.equal(await level.inputValue(), '40');
    const priorCommits = await page.evaluate(() => window.textCommits);
    await notes.fill('Another draft');
    assert.equal(await page.evaluate(() => window.edits), 1);
    assert.deepEqual(
      await page.evaluate(() => window.textCommits),
      priorCommits
    );
    await notes.blur();
    const commits = [...priorCommits, 'Another draft'];
    assert.deepEqual(await page.evaluate(() => window.textCommits), commits);
    await page.getByRole('button', { name: 'Save' }).click();
    await page.getByRole('link').click();
    assert.equal(await page.evaluate(() => window.actions), 2);
    assert.equal(
      await page.locator('[data-number-input-action]:enabled').count(),
      2
    );
    await page.getByRole('button', { name: 'Increment' }).click();
    assert.equal(await copies.inputValue(), '10');
    assert.deepEqual(await page.evaluate(() => window.steps), [10]);
    await notes.evaluate(field => field.form.reset());
    assert.equal(await notes.inputValue(), 'Saved');
    assert.deepEqual(await page.evaluate(() => window.textCommits), commits);
    assert.equal(await subject.inputValue(), 'Initial');
    assert.equal(await size.inputValue(), 's');
    assert.deepEqual(await paper.evaluate(submitted), ['letter', 'a5']);
    assert.equal(await ink.inputValue(), '#112233');
    assert.equal(await level.inputValue(), '20');
    assert.equal(await copies.inputValue(), '4');
    assert.ok(await page.getByRole('checkbox').isChecked());
    assert.ok(await page.getByRole('radio', { name: 'Brief' }).isChecked());
    assert.deepEqual(await page.evaluate(() => window.toggleEvents), []);
    await page.getByRole('checkbox').press('Space');
    await page.getByRole('radio', { name: 'Full' }).check();
    const events = [
      ['Checkbox', 'input', false],
      ['Checkbox', 'change', false],
      ['Radio', 'input', true],
      ['Radio', 'change', true]
    ];
    assert.deepEqual(await page.evaluate(() => window.toggleEvents), events);
    await notes.evaluate(field => field.form.reset());
    assert.deepEqual(await page.evaluate(() => window.toggleEvents), events);
    await page.evaluate(() => window.dispose());
    assert.ok(
      await page.evaluate(() => window.refs.every(node => node === null))
    );
    if (app !== 'vue') {
      if (html === nativeHTML) {
        await previews(page, true);
        assert.equal(
          await page.locator('[data-number-input-action]:disabled').count(),
          2
        );
      }
      await page.getByRole('checkbox').press('Space');
      assert.deepEqual(await page.evaluate(() => window.toggleEvents), events);
      await notes.fill('Native again');
      await notes.blur();
      assert.equal(await page.evaluate(() => window.edits), 1);
      assert.deepEqual(await page.evaluate(() => window.textCommits), commits);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    const source =
      html === nativeHTML ? 'fields/server' : app === 'vue' ? 'Vue' : 'React';
    throw new Error(
      app + ' enhancement failed on ' + source + ' HTML ' + errors.join('\n'),
      {
        cause: error
      }
    );
  } finally {
    await page.close();
  }
}

const sortKey = 'Name + "A&B" β';
const reportHTML = await server(
  'html',
  `
  import { renderTable } from 'kit95/table/server';
  const column = ${JSON.stringify(sortKey)};
  function report(caption) {
    return renderTable({
      caption,
      columns: [{ key: column, label: 'Name' }, { key: 'id', label: 'ID', sortable: false }],
      rows: [{ [column]: 'Report', id: 1 }],
      sort: { column, direction: 'asc' },
      sortButton(next) {
        return { form: 'files', name: 'sort', value: JSON.stringify(next) };
      }
    });
  }
  export const html = '<form id="files" action="/order"><input type="hidden" name="folder" value="inbox"></form>'
    + report('Files') + '<fieldset disabled>' + report('Locked') + '</fieldset>';
`
);

async function checkNativeTable(browser) {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.route('https://kit95.test/**', route =>
      route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8">' + reportHTML
      })
    );
    await page.goto('https://kit95.test/');
    const files = page.getByRole('table', { name: 'Files' });
    const locked = page.getByRole('table', { name: 'Locked' });
    assert.ok(await locked.getByRole('button').isDisabled());
    assert.equal(await files.getByRole('button').count(), 1);
    const heading = files.getByRole('columnheader', { name: 'Name' });
    assert.equal(await heading.getAttribute('aria-sort'), 'ascending');
    await Promise.all([
      page.waitForURL(url => url.pathname === '/order'),
      heading.getByRole('button').press('Enter')
    ]);
    const params = new URL(page.url()).searchParams;
    assert.deepEqual(
      [...params],
      [
        ['folder', 'inbox'],
        ['sort', JSON.stringify({ column: sortKey, direction: 'desc' })]
      ]
    );
  } finally {
    await page.close();
  }
}

const sectionLinks = await tabFixture(examples, server);
const fixtures = [];
for (const app of ['html', 'vue', 'solid', 'svelte', 'angular'])
  fixtures.push(await fixture(app));
const css = fixtures[0].css;
assert.ok(css);
for (const engine of process.argv.includes('--all-browsers')
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium']) {
  const browser = await engines[engine].launch(
    engine === 'chromium'
      ? process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : { channel: 'chrome' }
      : {}
  );
  try {
    await checkTabLinks(browser, sectionLinks);
    console.log(
      engine,
      'section links, tab history and native form validation passed'
    );
    await checkNativeTable(browser);
    console.log(
      engine,
      'table submitted the next sort order without JavaScript'
    );
    await checkNative(browser, css);
    console.log(
      engine,
      'native range, swatch, multiple selection and reset passed without JavaScript'
    );
    for (const sample of fixtures) {
      if (sample.app === 'vue' && engine === 'chromium')
        await checkNumericDraft(browser, sample);
      await check(browser, { ...sample, css });
      await check(browser, { ...sample, css, html: nativeHTML });
      console.log(
        engine,
        sample.app,
        'enhanced nine controls from both HTML sources'
      );
    }
  } finally {
    await browser.close();
  }
}
