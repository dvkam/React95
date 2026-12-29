import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { kitOptions, unpackKit } from '../internal/contracts/packed.mjs';
import { STANDALONE_CONTROLS } from './standalone-controls.ts';

const { examples, values } = kitOptions();
const react = join(examples, 'react');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const families = STANDALONE_CONTROLS.map(({ slug, smokeCheck, cssMarkers }) => {
  assert.ok(smokeCheck, 'Missing render fixture for ' + slug);
  return { slug, selector: cssMarkers[0], ...smokeCheck };
});

// Use the same component tree on the server and in the browser. Exercise
// composition and generated IDs with two copies of every family on one page.
function fixtureSource(kit) {
  const imports = STANDALONE_CONTROLS.map(
    ({ slug, components }) =>
      `import { ${components.join(', ')} } from '${kit}/${slug}/react';`
  );
  const controls = families.map(({ component }) => component);
  return `
    import { createElement as h, useEffect, useId, useLayoutEffect, useState } from 'react';
    ${imports.join('\n')}
    const fixtures = ${JSON.stringify(families)};
    const components = { ${controls.join(', ')} };
    const noop = () => {};
    const blocked = () => { throw new Error('Read-only field accepted an edit'); };
    const image = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="100"/%3E';

    function listen(field) {
      const commit = () => window.textCommits.push(field.value);
      field.addEventListener('change', commit);
      return () => field.removeEventListener('change', commit);
    }

    function ChoiceEvents() {
      function report(event) {
        const input = event.currentTarget;
        window.choiceEvents.push([input.name, event.type, input.checked]);
      }
      function click(event) {
        report(event);
        if (window.cancelChoice) event.preventDefault();
      }
      const handlers = { onInput: report, onChange: report, onClick: click };
      return h('form', { 'data-choice-events': '' },
        h(Checkbox, { name: 'duplex', label: 'Duplex', ...handlers }));
    }

    function ControlledChoices() {
      const [size, setSize] = useState('a4');
      return h('form', { 'data-controlled': '' },
        ['a4','letter'].map(value => h(Radio, {
          key: value, name: 'sheet', value, label: value, checked: value === size,
          onClick(event) { if (window.cancelChoice) event.preventDefault(); },
          onChange(event) {
            window.sheetEdits.push(event.currentTarget.value);
            if (!window.rejectChoice) setSize(value);
          }
        })));
    }

    function Sample({ fixture }) {
      const { component, props, children } = fixture;
      const [tab, select] = useState('General');
      const [query, edit] = useState('');
      switch (component) {
        case 'TabBody':
          return h('div', null,
            h(Tabs, { value: tab, onChange: select, 'aria-label': 'Settings' },
              h(Tab, { value: 'General' }, 'General'),
              h(Tab, { value: 'Paper' }, 'Paper')),
            h(TabBody, { role: 'tabpanel' }, tab));
        case 'Table':
          return h(Table, props,
            h(TableHead, null, h(TableRow, null,
              h(TableHeadCell, { onSort: noop, sort: 'asc' }, 'Name'))),
            h(TableBody, null, h(TableRow, null,
              h(TableDataCell, null, 'Letter.txt'))));
        case 'MenuList':
          return h(MenuList, props, h(MenuListItem, null, 'Open'), h(MenuListItem, null, 'Save'));
        case 'FileDropField':
          return h(FileDropField, { onPick: noop });
        case 'FilterBar': {
          const choices = values => values.map(value => ({ value, label: value }));
          return h('form', null,
            h(FilterBar, { ...props, onRemove: noop, onClear: noop,
              addFilterConfig: {
                fields: choices(['Name', 'Type']),
                operators: choices(['is']),
                getValueOptions: field => choices(field === 'Name' ? ['Jo', 'Sam'] : ['PDF', 'PNG']),
                onApply: noop
              }
            }),
            h('button', { type: 'reset' }, 'Reset filter'));
        }
        case 'Checkbox':
          return h('form', null,
            h(Checkbox, { ...props, name:'flag', readOnly:true, onChange:blocked }),
            h(Checkbox, { name:'fixed', label:'Fixed flag', checked:true, readOnly:true, onChange:blocked }));
        case 'Radio':
          return h('form', null,
            h(Radio, { ...props, name:'mode', readOnly:true, onChange:blocked }),
            h(Radio, { name:'mode', value:true, label:'Alternative', readOnly:true, onChange:blocked }),
            h(Radio, { name:'paper', value:'a4', label:'A4', checked:true, readOnly:true, onChange:blocked }),
            h(Radio, { name:'paper', value:'letter', label:'Letter', checked:false, readOnly:true, onChange:blocked }));
        case 'ColorInput':
          return h('form', null,
            h(ColorInput, { ...props, readOnly: true, onChange: blocked, onInput: blocked }),
            h(ColorInput, {
              name: 'paper-ink', defaultValue: '#112233', 'aria-label': 'Paper ink',
              onChange(event) { window.colorEdits.push(event.currentTarget.value); }
            }));
        case 'Slider':
          return h(RangeForm, { props });
        case 'Select':
          return h('form', null,
            h(Select, { ...props, options: [{ value: '3', label: 'March' }] }),
            h(SelectNative, {
              'aria-label':'Size', name:'size', defaultValue:'s', readOnly:true, onChange:blocked, onInput:blocked,
              options:[{value:'s',label:'Small'},{value:'m',label:'Medium'},{value:'m',label:'Alternate'}]
            }),
            h(SelectNative, {
              'aria-label':'Stock', name:'stock', value:'missing',
              options:[{label:'Unavailable',disabled:true,options:[{value:'10'}]},{value:'10'},{value:'20'}]
            }),
            h(SelectNative, {
              'aria-label':'Sheets', name:'sheets', multiple:true, defaultValue:['a4','letter','draft'],
              readOnly:true, onChange:blocked, onInput:blocked,
              options:[{value:'letter'}, {label:'ISO',options:[{value:'a4'},{value:'a5'}]},
                {label:'Other',disabled:true,options:[{value:'draft'}]}]
            }));
        case 'NumberInput':
          return h('form', null,
            h(NumberInput, { ...props, name: 'copies', step: 0.5 }),
            h(NumberInput, { name: 'fixed-number', value: 4, onChange: blocked }));
        case 'TextInput':
          return h('form', null,
            h(TextInput, { name: 'title', defaultValue: 'Title' }),
            h(TextInput, { name: 'fixed-title', value: 'Title', onChange: blocked }),
            h(TextInput, { name: 'fixed-quantity', type: 'number', value: '', onChange: blocked }),
            h(TextInput, { ...props, ref: listen, name: 'notes', defaultValue: 'Notes\\r\\nRevision' }));
        case 'TokenField':
          return h(TokenField, { ...props, query, onQueryChange: next => { if (next.length <= 4) edit(next); }, onChange: noop });
        case 'TransferQueue':
          return h(TransferQueue, { onAction: noop,
            items: [{ id: 'a', name: 'Letter.txt', attemptId: 1, phase: 'queued' }] });
        case 'VersionCompare':
          return h(VersionCompare, { ...props, onRevealChange: noop,
            before: { ...props.before, src: image }, after: { ...props.after, src: image } });
        default:
          return h(components[component], props, children);
      }
    }

    function RangeForm({ props }) {
      const owner = useId();
      return h('div', null, h('form', { id: owner }),
        h(Slider, {
          ...props, form: owner,
          onKeyDown(event) { if (event.key === 'ArrowRight') event.preventDefault(); },
          onChange(value) { window.sliderEdits.push(['change', value]); },
          onChangeCommitted(value) { window.sliderEdits.push(['commit', value]); }
        }));
    }

    export function App({ ready, restore = noop }) {
      useLayoutEffect(restore, [restore]);
      useEffect(() => { ready(); }, []);
      return ['original', 'highContrast'].map(theme =>
        h('section', { key: theme, ['data-${kit}-theme']: theme },
          h(ChoiceEvents),h(ControlledChoices),
          h('div',{'data-native-calendar':''},h(DatePickerWithNativeMonth,{date:'1995-08-24'})),
          fixtures.map(fixture =>
            h('div', { key: fixture.slug, 'data-family': fixture.slug },
              h(Sample, { fixture })))));
    }
  `;
}

async function buildFixture() {
  // Resolve all dependencies from the installed example, including Kit95's
  // optional React peers. Never bundle the checkout's source or React copy.
  const scratch = mkdtempSync(join(react, 'hydration-'));
  try {
    const app = join(scratch, 'app.mjs');
    const client = join(scratch, 'client.mjs');
    const kit = values.kit ? unpackKit(scratch, values.kit) : 'kit95';
    const requireApp = createRequire(app);
    writeFileSync(app, fixtureSource(kit));
    writeFileSync(
      client,
      `
      import { createElement } from 'react';
      import { hydrateRoot } from 'react-dom/client';
      import { captureTextInputDraft } from '${kit}/text-input/react';
      import { App } from './app.mjs';
      window.sliderEdits = [];
      window.colorEdits = [];
      const report = error => { window.issues.push(error.message); };
      window.issues = [];
      window.textCommits = [];
      window.choiceEvents = [];
      window.sheetEdits = [];
      window.cancelChoice = true;
      const root = document.getElementById('root');
      const drafts = Array.from(root.querySelectorAll('textarea[name="notes"]'),
        field => captureTextInputDraft(field));
      const restore = () => drafts.forEach(apply => apply());
      window.root = hydrateRoot(root,
        createElement(App, { restore, ready() { window.committed = true; } }),
        { onRecoverableError: report, onCaughtError: report, onUncaughtError: report });
    `
    );
    const { App } = await import(pathToFileURL(app).href);
    const { createElement } = requireApp('react');
    const { renderToString } = requireApp('react-dom/server');
    const markup = renderToString(createElement(App));
    const css = ['controls', 'themes/original', 'themes/highContrast']
      .map(path =>
        readFileSync(requireApp.resolve(kit + '/' + path + '.css'), 'utf8')
      )
      .join('\n');
    const html = `<!doctype html><meta charset="utf-8"><style>${css}</style><main id="root">${markup}</main>`;
    const { build } = requireApp('vite');
    const [{ output }] = await build({
      root: react,
      configFile: false,
      logLevel: 'error',
      define: { 'process.env.NODE_ENV': JSON.stringify('development') },
      build: {
        write: false,
        minify: false,
        lib: { entry: client, formats: ['iife'], name: 'Hydration' }
      }
    });
    const script = output.find(
      asset => asset.type === 'chunk' && asset.isEntry
    );
    assert.ok(script, 'Missing hydration script');
    return { html, kit, script: script.code };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// Scripted clicks also work on the visually hidden native inputs. Check the
// painted tick and dot alongside the value the browser will submit.
function readChoices(section) {
  return ['checkbox', 'radio'].map(kind => {
    const form = section.querySelector('[data-family="' + kind + '"] form');
    for (const input of form.elements) {
      const box = input.nextElementSibling;
      const icon = box.firstElementChild;
      const painted =
        kind === 'radio'
          ? icon?.getBoundingClientRect().width > 0
          : icon && getComputedStyle(icon, '::after').content === '""';
      const fallback = getComputedStyle(box, '::after').content === '""';
      if (Boolean(painted || fallback) !== input.checked)
        throw new Error('Stale ' + kind + ' mark for ' + input.name);
    }
    return Object.fromEntries(new FormData(form));
  });
}

async function checkPickerEvents(page, first, level) {
  const submitted = () =>
    level.evaluate(field => new FormData(field.form).get(field.name));
  const composing = await level.evaluate(field =>
    [{ isComposing: true }, { keyCode: 229 }].map(props =>
      field.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'End',
          bubbles: true,
          cancelable: true,
          ...props
        })
      )
    )
  );
  assert.deepEqual(composing, [true, true]);
  await level.press('ArrowRight');
  assert.equal(await submitted(), '35');
  assert.deepEqual(await page.evaluate(() => window.sliderEdits), []);
  await level.press('ArrowUp');
  assert.equal(await submitted(), '36');
  await level.evaluate(field => field.form.reset());
  assert.equal(await submitted(), '25');
  assert.equal(await level.getAttribute('aria-valuenow'), '25');
  assert.deepEqual(await page.evaluate(() => window.sliderEdits), [
    ['change', 36],
    ['commit', 36]
  ]);
  const ink = first.locator('input[name=paper-ink]');
  const colors = await ink.evaluate(field => {
    const property = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    );
    function choose() {
      property.set.call(field, '#aabbcc');
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    choose();
    field.form.reset();
    const reset = field.value;
    choose();
    return [reset, field.value, window.colorEdits];
  });
  assert.deepEqual(colors, ['#112233', '#aabbcc', ['#aabbcc', '#aabbcc']]);
}

async function checkPage(page, { html, script, kit }) {
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setContent(html);
  const first = page.locator(`section[data-${kit}-theme="original"]`);
  // These two months start on Tuesday and have 31 days. The grid can
  // reflect both edits without adding or removing a single day button.
  const calendar = first.locator('[data-native-calendar]');
  await calendar.getByRole('combobox', { name: 'Month' }).selectOption('10');
  await calendar.getByRole('spinbutton', { name: 'Year' }).fill('2002');
  const ink = first.locator('input[name=accent]');
  const size = first.locator('select[name=size]');
  const sheets = first.getByRole('listbox', { name: 'Sheets' });
  const selectedSheets = () =>
    sheets.evaluate(node => new FormData(node.form).getAll(node.name));
  assert.deepEqual(await selectedSheets(), ['letter', 'a4']);
  await sheets.selectOption(['a4', 'a5']);
  const level = first.locator('input[name=volume]');
  const previews = () =>
    first.evaluate(
      (section, scope) =>
        ['input[name=accent]', 'input[name=volume]'].map(selector => {
          const input = section.querySelector(selector);
          const styled = input.parentElement.querySelector(
            '.' + scope + '-color-input__preview,.' + scope + '-slider-thumb'
          );
          return [
            getComputedStyle(input).opacity,
            getComputedStyle(styled).visibility
          ];
        }),
      kit
    );
  assert.deepEqual(await previews(), [
    ['1', 'hidden'],
    ['1', 'hidden']
  ]);
  assert.equal(await level.getAttribute('aria-valuenow'), null);
  await level.fill('35');
  await ink.evaluate(node => {
    const field = node;
    field.value = '#445566';
  });
  await size.selectOption({ index: 2 });
  await first.evaluate(section => {
    for (const input of section.querySelectorAll(
      '[data-family="checkbox"] input, [data-family="radio"] input:not(:checked)'
    ))
      input.click();
  });
  assert.deepEqual(await first.evaluate(readChoices), [
    {},
    { mode: 'true', paper: 'letter' }
  ]);
  const numbers = first.locator('[data-family="number-input"] form');
  const copies = numbers.locator('input[name=copies]');
  const empty = page.locator(
    `section[data-${kit}-theme="highContrast"] input[name=copies]`
  );
  const submitted = () =>
    numbers.evaluate(form => Object.fromEntries(new FormData(form)));
  assert.equal(await numbers.locator('button:disabled').count(), 4);
  await copies.fill('3.50');
  await numbers.locator('input[name=fixed-number]').fill('6');
  await empty.fill('');
  const quantity = first.locator('input[name=fixed-quantity]');
  await quantity.press('-');
  assert.ok(await quantity.evaluate(input => input.validity.badInput));
  const fixedTitle = first.locator('input[name=fixed-title]');
  await fixedTitle.fill('Early');
  const draft = first.locator('input[name=title]');
  await draft.fill('Unsaved draft');
  const notes = first.locator('textarea[name="notes"]');
  const original = 'Notes\nRevision';
  const edited = 'First line\nSecond line';
  assert.equal(await notes.inputValue(), original);
  const cleared = page.locator(
    `section[data-${kit}-theme="highContrast"] textarea[name="notes"]`
  );
  await cleared.fill('');
  await notes.fill(edited);
  await notes.evaluate(field => field.setSelectionRange(2, 7, 'backward'));
  const before = await page.evaluateHandle(
    fixtures => {
      const root = document.getElementById('root');
      for (const { slug, selector } of fixtures) {
        const copies = root.querySelectorAll('[data-family="' + slug + '"]');
        if (
          copies.length !== 2 ||
          !Array.from(copies).every(copy => copy.querySelector(selector))
        ) {
          throw new Error('Missing SSR markup for ' + slug);
        }
      }
      const nodes = Array.from(root.querySelectorAll('*'));
      const ids = nodes.map(node => node.id).filter(Boolean);
      if (new Set(ids).size !== ids.length)
        throw new Error('Duplicate server IDs');
      return { nodes, ids, active: document.activeElement };
    },
    families.map(({ slug, selector }) => ({
      slug,
      selector: selector.replaceAll('kit95-', kit + '-')
    }))
  );
  await page.addScriptTag({ content: script });
  await page.waitForFunction(() => window.committed || window.issues?.length);
  assert.deepEqual(await page.evaluate(() => window.issues), []);
  await page.evaluate(async ({ nodes, ids, active }) => {
    await new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    );
    const after = Array.from(document.querySelectorAll('#root *'));
    if (after.length !== nodes.length)
      throw new Error('Hydration changed the element count');
    const changed = after.find((node, i) => node !== nodes[i]);
    if (changed)
      throw new Error(
        'Replaced server element in ' +
          changed.closest('[data-family]')?.dataset.family
      );
    const actual = after.map(node => node.id).filter(Boolean);
    if (actual.length !== ids.length || actual.some((id, i) => id !== ids[i])) {
      throw new Error('Hydration changed element IDs');
    }
    if (document.activeElement !== active)
      throw new Error('Hydration moved focus');
  }, before);
  assert.equal(
    await calendar.getByRole('grid').getAttribute('aria-label'),
    'October 2002'
  );
  assert.equal(await draft.inputValue(), 'Unsaved draft');
  assert.equal(await quantity.inputValue(), '');
  assert.ok(await quantity.evaluate(input => input.validity.valid));
  assert.deepEqual(await previews(), [
    ['0', 'visible'],
    ['0', 'visible']
  ]);
  assert.equal(await level.inputValue(), '35');
  assert.equal(await level.getAttribute('aria-valuenow'), '35');
  assert.deepEqual(
    await notes.evaluate(field => [
      field.value,
      field.selectionStart,
      field.selectionEnd,
      field.selectionDirection,
      field.defaultValue.replace(/\r\n?/g, '\n'),
      new FormData(field.form).get(field.name)
    ]),
    [edited, 2, 7, 'backward', original, edited]
  );
  assert.equal(await cleared.inputValue(), '');
  await cleared.evaluate(field => field.form.reset());
  assert.equal(await cleared.inputValue(), original);
  assert.equal(await notes.inputValue(), edited);
  assert.equal(await fixedTitle.inputValue(), 'Title');
  assert.equal(await empty.inputValue(), '');
  assert.equal(await numbers.locator('button:disabled').count(), 0);
  assert.deepEqual(await submitted(), { copies: '3.50', 'fixed-number': '4' });
  await numbers.getByRole('button', { name: 'Increment' }).first().click();
  assert.equal(await copies.inputValue(), '4');
  await numbers.evaluate(form => form.reset());
  assert.deepEqual(await submitted(), { copies: '3', 'fixed-number': '4' });
  const locked = [{ fixed: 'on' }, { mode: 'true', paper: 'a4' }];
  assert.deepEqual(await first.evaluate(readChoices), locked);
  const radios = first.locator('[data-family="radio"] input[name="mode"]');
  await radios.first().evaluate(input => input.click());
  await radios.last().press('ArrowLeft');
  await first.locator('input[name="flag"]').press('Space');
  await first.locator('input[name="fixed"]').press('Space');
  await first
    .locator('input[name="paper"][value="letter"]')
    .evaluate(input => input.click());
  assert.deepEqual(await first.evaluate(readChoices), locked);
  await first.evaluate(section => {
    for (const form of section.querySelectorAll(
      '[data-family="checkbox"] form,[data-family="radio"] form'
    ))
      form.reset();
  });
  assert.deepEqual(await first.evaluate(readChoices), [
    { flag: 'yes', fixed: 'on' },
    { mode: 'false', paper: 'a4' }
  ]);
  const filters = first.locator('[data-family="filter-bar"] form');
  await filters.getByRole('button', { name: /Add filter/ }).click();
  const field = filters.getByLabel('Field');
  const value = filters.getByLabel('Value');
  await field.selectOption('Type');
  await value.selectOption('PNG');
  const reset = filters.getByRole('button', { name: 'Reset filter' });
  await filters.evaluate(form => {
    form.addEventListener('reset', event => event.preventDefault(), {
      once: true
    });
  });
  // A real click can run microtasks before the last reset listener.
  await reset.click();
  assert.equal(await field.inputValue(), 'Type');
  assert.equal(await value.inputValue(), 'PNG');
  await reset.click();
  await value.locator('option[value="Jo"]').waitFor({ state: 'attached' });
  assert.equal(await field.inputValue(), 'Name');
  assert.equal(await value.inputValue(), 'Jo');
  await filters.getByRole('button', { name: 'Cancel' }).click();
  const sheetsForm = first.locator('form[data-controlled]');
  const letter = sheetsForm.locator('[value=letter]');
  const sheetReport = () =>
    sheetsForm.evaluate(form => [
      new FormData(form).getAll('sheet'),
      window.sheetEdits
    ]);
  await letter.evaluate(node => node.click());
  assert.deepEqual(await sheetReport(), [['a4'], []]);
  await page.evaluate(() => {
    window.cancelChoice = false;
    window.rejectChoice = true;
  });
  await letter.evaluate(node => node.click());
  assert.deepEqual(await sheetReport(), [['a4'], ['letter']]);
  await page.evaluate(() => {
    window.rejectChoice = false;
  });
  await letter.evaluate(node => node.click());
  await sheetsForm.evaluate(form => form.reset());
  assert.deepEqual(await sheetReport(), [['letter'], ['letter', 'letter']]);
  await page.evaluate(() => {
    window.cancelChoice = true;
  });
  const choices = first.locator('form[data-choice-events]');
  const duplex = choices.locator('[name=duplex]');
  const report = () =>
    choices.evaluate(form => [
      window.choiceEvents,
      Object.fromEntries(new FormData(form))
    ]);
  const canceled = [['duplex', 'click', true]];
  const accepted = ['click', 'change', 'input'].map(type => [
    'duplex',
    type,
    true
  ]);
  await duplex.press('Space');
  assert.deepEqual(await report(), [canceled, {}]);
  await page.evaluate(() => {
    window.cancelChoice = false;
  });
  await duplex.press('Space');
  const printed = { duplex: 'on' };
  assert.deepEqual(await report(), [[...canceled, ...accepted], printed]);
  await choices.evaluate(form => form.reset());
  assert.deepEqual(await report(), [[...canceled, ...accepted], {}]);
  await duplex.press('Space');
  assert.deepEqual(await report(), [
    [...canceled, ...accepted, ...accepted],
    printed
  ]);
  const attempt = async () => {
    await ink.evaluate(input => {
      // Use the browser setter so React can observe the native edit.
      const property = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      );
      property.set.call(input, '#123456');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await size.selectOption({ index: 1 });
    await sheets.selectOption('letter');
  };
  const stock = first.locator('select[name=stock]');
  await stock.selectOption('20');
  assert.deepEqual(
    await stock.evaluate(node => [
      node.selectedIndex,
      new FormData(node.form).get(node.name)
    ]),
    [1, '10']
  );
  const color = () =>
    ink.evaluate(node => [
      new FormData(node.form).get(node.name),
      node.nextElementSibling.style.backgroundColor
    ]);
  assert.deepEqual(await color(), ['#445566', 'rgb(68, 85, 102)']);
  await attempt();
  assert.deepEqual(await color(), ['#445566', 'rgb(68, 85, 102)']);
  assert.equal(await size.evaluate(node => node.selectedIndex), 2);
  assert.deepEqual(await selectedSheets(), ['a4', 'a5']);
  await ink.evaluate(node => node.form.reset());
  await size.evaluate(node => node.form.reset());
  await attempt();
  assert.deepEqual(await color(), ['#135790', 'rgb(19, 87, 144)']);
  assert.equal(await size.evaluate(node => node.selectedIndex), 0);
  assert.deepEqual(await selectedSheets(), ['letter', 'a4']);
  await notes.evaluate(field => field.form.reset());
  assert.equal(await notes.inputValue(), original);
  const priorCommits = await page.evaluate(() => window.textCommits);
  await notes.fill('After hydration');
  assert.equal(await notes.inputValue(), 'After hydration');
  assert.deepEqual(await page.evaluate(() => window.textCommits), priorCommits);
  await notes.blur();
  const commits = [...priorCommits, 'After hydration'];
  assert.deepEqual(await page.evaluate(() => window.textCommits), commits);
  await notes.evaluate(field => field.form.reset());
  assert.equal(await notes.inputValue(), original);
  assert.deepEqual(await page.evaluate(() => window.textCommits), commits);

  // Native keyboard input should reach the React handlers after hydration.
  const query = first.getByRole('combobox', { name: 'Find a person' });
  await query.fill('Ada');
  assert.equal(await query.inputValue(), 'Ada');
  await query.fill('Declined');
  assert.equal(await query.inputValue(), 'Ada');
  await checkPickerEvents(page, first, level);
  await first.getByRole('tab', { name: 'General' }).press('ArrowRight');
  await first
    .locator('[role="tab"][aria-selected="true"]:focus')
    .filter({ hasText: 'Paper' })
    .waitFor();
  await first.getByRole('treeitem', { name: 'Letter.txt' }).press('ArrowLeft');
  await first
    .getByRole('treeitem', { name: 'Files', exact: true })
    .and(page.locator(':focus'))
    .waitFor();
  await notes.evaluate(field => {
    window.root.unmount();
    field.dispatchEvent(new Event('change'));
  });
  assert.deepEqual(await page.evaluate(() => window.textCommits), commits);
  assert.equal(await page.locator('#root *').count(), 0);
  assert.deepEqual(await page.evaluate(() => window.issues), []);
  assert.deepEqual(errors, []);
}

const fixture = await buildFixture();
const browsers = values['all-browsers']
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
for (const name of browsers) {
  const options =
    name === 'chromium'
      ? process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : { channel: 'chrome' }
      : {};
  const browser = await engines[name].launch(options);
  try {
    await checkPage(await browser.newPage(), fixture);
    console.log(
      `${name} ${browser.version()} hydrated ${families.length} React families`
    );
  } finally {
    await browser.close();
  }
}
