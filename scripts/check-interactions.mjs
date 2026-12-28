import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

if (!process.argv[2])
  throw new Error('Pass the directory created by verify:package --examples.');
const directory = resolve(process.argv[2]);
const require = createRequire(join(directory, 'examples/html/package.json'));
const { chromium, firefox, webkit } = require('playwright-core');
const { exports: entries } = JSON.parse(
  readFileSync(join(directory, 'package.json'), 'utf8')
);
const controls = [
  'Button',
  'TextInput',
  'Checkbox',
  'Radio',
  'Anchor',
  'Select',
  'MenuList',
  'Tooltip',
  'Slider',
  'DatePicker',
  'ColorInput',
  'FileDropField',
  'TransferQueue',
  'Table',
  'TreeView',
  'NumberInput',
  'Tabs'
];
const styles = [entries['./themes/*.css'].replace('*', 'original')];
const modules = {};
for (const name of controls) {
  const slug = name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  styles.push(entries['./' + slug + '.css']);
  modules[name] = entries['./' + slug + '/dom'].import;
}
modules.queue = entries['./transfer-queue/core'].import;
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
${styles.map(path => `<link rel="stylesheet" href="${path}">`).join('\n')}
<body style="margin:0"><form data-kit95-theme="original"></form>`;

// Serve the packed files without a bundler, framework runtime or live server.
const assets = new Map();
for (const path of readdirSync(join(directory, 'dist'), { recursive: true })) {
  if (/\.(css|js)$/.test(path))
    assets.set(
      '/dist/' + path.split(sep).join('/'),
      join(directory, 'dist', path)
    );
}

async function mount(paths) {
  const form = document.querySelector('form');
  const controls = [];
  const library = Object.fromEntries(
    await Promise.all(
      Object.entries(paths).map(async ([name, path]) => [
        name,
        await import(new URL(path, location.href).href)
      ])
    )
  );
  function add(name, options) {
    const host = document.createElement('div');
    form.append(host);
    const control = library[name]['mount' + name](host, options);
    controls.push(control);
    return control;
  }
  form.onsubmit = event => {
    event.preventDefault();
    window.submitted = Object.fromEntries(new FormData(form));
  };
  const submit = { type: 'submit', children: 'Save' };
  const save = add('Button', { ...submit, disabled: true });
  add('Button', { type: 'reset', children: 'Reset' });
  add('TextInput', {
    name: 'title',
    ariaLabel: 'Title',
    required: true,
    onInput: value => save.update({ ...submit, disabled: !value })
  });
  add('Checkbox', { name: 'draft', label: 'Draft', value: 'yes' });
  add('Radio', {
    name: 'format',
    label: 'Brief',
    value: 'brief',
    defaultChecked: true
  });
  add('Radio', { name: 'format', label: 'Full', value: 'full' });
  add('Anchor', { children: 'Instructions', href: '#instructions' });
  add('Select', {
    name: 'paper',
    ariaLabel: 'Paper',
    width: 160,
    options: [
      { label: 'Letter', value: 'letter' },
      { label: 'A4', value: 'a4' },
      { label: 'A5', value: 'a5' }
    ]
  });
  add('MenuList', {
    ariaLabel: 'File',
    items: [
      { id: 'save', label: 'Save file' },
      { id: 'print', label: 'Print', disabled: true },
      { id: 'close', label: 'Close' }
    ],
    onSelect: id => {
      window.command = id;
    }
  });
  add('Tooltip', { trigger: 'Help', text: 'Press F1', enterDelay: 0 });
  add('Slider', {
    name: 'copies',
    ariaLabel: 'Copies',
    size: 200,
    min: 1,
    max: 5,
    defaultValue: 2,
    marks: true,
    onChangeCommitted: value => {
      window.copies = value;
    }
  });
  add('ColorInput', {
    name: 'ink',
    ariaLabel: 'Ink',
    defaultValue: '#008080',
    onChange: color => {
      window.ink = color;
    }
  });
  add('DatePicker', {
    date: '2024-01-31',
    onAccept: date => {
      window.delivery = date;
    }
  });

  const queue = library.queue.createTransferQueue();
  const pick = {
    accept: ['.pdf'],
    maxBytes: 100,
    onPick: ({ accepted }) => queue.enqueue(accepted)
  };
  const picker = add('FileDropField', pick);
  const transfers = {
    browseFocus: picker.input,
    onAction(id, action) {
      if (action === 'retry') queue.start(id).report({ type: 'complete' });
      if (action === 'cancel') queue.cancel(id);
      if (action === 'remove') queue.remove(id);
    }
  };
  const list = add('TransferQueue', transfers);
  const unsubscribe = queue.subscribe(() => {
    const items = queue.getSnapshot();
    list.update({ ...transfers, items });
    picker.update({ ...pick, existingNames: items.map(item => item.name) });
  });
  window.startTransfer = () => {
    const attempt = queue.start(queue.getSnapshot()[0].id);
    attempt.report({ type: 'progress', sent: 2, total: 4 });
    window.stale = () => attempt.report({ type: 'complete' });
  };
  const files = {
    ariaLabel: 'Files',
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'size', label: 'Bytes', sortable: false }
    ],
    rows: [
      { name: 'B.pdf', size: 2 },
      { name: 'A.pdf', size: 4 }
    ],
    onSort(sort) {
      const sign = sort.direction === 'asc' ? 1 : -1;
      const rows = files.rows.toSorted(
        (a, b) => sign * a.name.localeCompare(b.name)
      );
      table.update({ ...files, sort, rows });
    }
  };
  const table = add('Table', files);
  add('TreeView', {
    ariaLabel: 'Folders',
    tree: [
      {
        id: 'docs',
        label: 'Documents',
        items: [{ id: 'proofs', label: 'Proofs' }]
      },
      { id: 'archive', label: 'Archive', disabled: true },
      { id: 'pictures', label: 'Pictures' }
    ]
  });
  /** @type {{ current: HTMLInputElement | null }} */
  const ref = { current: null };
  const quantity = {
    ariaLabel: 'Pages',
    defaultValue: 2,
    ref,
    onChange: value => window.commits.push(value)
  };
  window.commits = [];
  const number = add('NumberInput', quantity);
  window.wrapNumber = () => {
    const field = ref.current;
    number.update({ ...quantity, as: 'section', style: { width: 140 } });
    return field === ref.current && field === document.activeElement;
  };
  const label = document.createElement('span');
  label.textContent = 'Notes';
  const panel = document.createElement('input');
  panel.setAttribute('aria-label', 'Memo');
  const main = { value: 'main', label: 'Main', panel: 'Main settings' };
  const notes = { value: 'notes', label, panel };
  const ariaLabel = 'Settings';
  const tabs = add('Tabs', {
    ariaLabel,
    items: [main, { ...notes, href: '#notes' }]
  });
  window.unlinkTab = () => tabs.update({ ariaLabel, items: [main, notes] });
  window.dispose = () => {
    unsubscribe();
    for (const control of controls) control.destroy();
    return (
      ref.current === null &&
      [...form.children].every(host => !host.hasChildNodes())
    );
  };
}

function button(page, name) {
  return page.getByRole('button', { name, exact: true });
}
async function focused(locator) {
  assert.ok(
    await locator.evaluate(el => el.matches(':focus')),
    'Expected focus on ' + locator
  );
}

async function checkForm(page, rtl) {
  const save = button(page, 'Save');
  assert.ok(await save.isDisabled());
  const title = page.getByRole('textbox', { name: 'Title' });
  await title.fill('Proposal');
  assert.ok(await save.isEnabled());
  const draft = page.getByRole('checkbox', { name: 'Draft' });
  await draft.press('Space');
  assert.ok(await draft.isChecked());
  await page.getByRole('radio', { name: 'Brief' }).press('ArrowDown');
  assert.ok(await page.getByRole('radio', { name: 'Full' }).isChecked());
  await page.getByRole('link', { name: 'Instructions' }).press('Enter');
  await page.waitForURL('**/#instructions');

  const paper = button(page, 'Paper');
  await paper.evaluate(trigger =>
    trigger.addEventListener('keydown', event => event.preventDefault(), {
      once: true
    })
  );
  await paper.press('Enter');
  assert.equal(await paper.getAttribute('aria-expanded'), 'false');
  await paper.press('Enter');
  await focused(page.getByRole('option', { name: 'Letter' }));
  assert.equal(await page.evaluate(() => window.submitted), undefined);
  await page.keyboard.press('Escape');
  await focused(paper);
  await paper.click();
  await page.keyboard.press('End');
  const option = page.getByRole('option', { name: 'A5' });
  await focused(option);
  await checkFocusRing(option);
  await page.keyboard.press('Escape');
  await focused(paper);
  assert.equal(await paper.textContent(), 'Letter');
  await paper.press('Space');
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  assert.equal(await paper.textContent(), 'A4');
  const range = page.getByRole('slider', { name: 'Copies' });
  await range.press(rtl ? 'ArrowLeft' : 'ArrowRight');
  assert.equal(await page.evaluate(() => window.copies), 3);
  assert.equal(await range.getAttribute('aria-valuenow'), '3');
  await range.click({ position: { x: rtl ? 50 : 150, y: 8 } });
  assert.equal(await page.evaluate(() => window.copies), 4);
  const ink = page.getByLabel('Ink');
  // Playwright cannot operate the OS color dialog.
  await ink.evaluate(el => {
    const input = el;
    input.value = '#ff0000';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  assert.equal(await page.evaluate(() => window.ink), '#ff0000');
  const preview = page.locator('.kit95-color-input__preview');
  assert.equal(
    await preview.evaluate(el => el.style.backgroundColor),
    'rgb(255, 0, 0)'
  );
  await save.click();
  assert.deepEqual(await page.evaluate(() => window.submitted), {
    title: 'Proposal',
    draft: 'yes',
    format: 'full',
    paper: 'a4',
    copies: '4',
    ink: '#ff0000'
  });
  await button(page, 'Reset').click();
  assert.deepEqual(
    await page.evaluate(() =>
      Object.fromEntries(new FormData(document.forms[0]))
    ),
    {
      title: '',
      format: 'brief',
      paper: 'letter',
      copies: '2',
      ink: '#008080'
    }
  );
  // Native reset runs after the listeners. Wait for the custom UI to catch up.
  await page.waitForFunction(
    () =>
      document.querySelector('.kit95-select__content').textContent ===
        'Letter' &&
      document
        .querySelector('input[type=range]')
        .getAttribute('aria-valuenow') === '2' &&
      document.querySelector('.kit95-color-input__preview').style
        .backgroundColor === 'rgb(0, 128, 128)'
  );
  assert.equal(
    await page.locator('.kit95-checkbox__checkmark').count(),
    0,
    'Reset left the checkbox marked'
  );
}

async function checkPopups(page, rtl) {
  const first = page.getByRole('menuitem', { name: 'Save file' });
  await first.press('ArrowDown');
  await focused(page.getByRole('menuitem', { name: 'Close' }));
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => window.command), 'close');
  await page.keyboard.press('s');
  await focused(first);
  const help = page.locator('.kit95-tooltip-trigger');
  await page.keyboard.press('Tab');
  await focused(help);
  const tip = page.getByRole('tooltip');
  await tip.waitFor();
  assert.equal(await tip.textContent(), 'Press F1');
  assert.equal(
    await help.getAttribute('aria-describedby'),
    await tip.getAttribute('id')
  );
  await page.keyboard.press('Escape');
  await tip.waitFor({ state: 'hidden' });
  await focused(help);

  await page.getByRole('combobox', { name: 'Month' }).click();
  await page.getByRole('option', { name: 'February' }).click();
  await button(page, 'Thursday, February 29, 2024').press(
    rtl ? 'ArrowLeft' : 'ArrowRight'
  );
  await focused(button(page, 'Friday, March 1, 2024'));
  await page.keyboard.press('PageUp');
  await page.getByRole('spinbutton', { name: 'Year' }).fill('2001');
  await button(page, 'OK').click();
  assert.equal(await page.evaluate(() => window.delivery), '2001-02-01');
}

async function checkFiles(page) {
  const input = page.locator('input[type=file]');
  const proof = {
    name: 'proof.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('test')
  };
  await input.setInputFiles([
    proof,
    { ...proof, name: 'wrong.txt', mimeType: 'text/plain' }
  ]);
  assert.equal(await input.inputValue(), '');
  await button(page, 'Dismiss wrong.txt').press('Enter');
  await focused(input);
  await input.setInputFiles(proof);
  const rejected = page.getByRole('list', { name: 'Rejected files' });
  assert.match(await rejected.innerText(), /already in the queue/);
  // A real click can flush microtasks before this later listener cancels reset.
  await page.evaluate(() =>
    document.forms[0].addEventListener('reset', e => e.preventDefault(), {
      once: true
    })
  );
  await button(page, 'Reset').click();
  assert.equal(await rejected.count(), 1, 'Canceled reset cleared rejection');
  await button(page, 'Reset').click();
  await rejected.waitFor({ state: 'detached' });
  await button(page, 'Remove proof.pdf').press('Enter');
  await focused(input);

  const well = page.locator('.kit95-file-drop-field__well');
  await well.evaluate(el => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(
      new File(['test'], 'proof.pdf', { type: 'application/pdf' })
    );
    for (const type of ['dragenter', 'dragover', 'drop']) {
      el.dispatchEvent(
        new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer })
      );
    }
  });
  await button(page, 'Remove proof.pdf').waitFor();
  await page.evaluate(() => window.startTransfer());
  const progress = page.getByRole('progressbar', {
    name: 'Upload progress for proof.pdf'
  });
  assert.equal(await progress.getAttribute('value'), '50');
  await button(page, 'Cancel proof.pdf').click();
  assert.equal(await page.evaluate(() => window.stale()), false);
  await button(page, 'Retry proof.pdf').press('Enter');
  assert.equal(await progress.getAttribute('value'), '100');
  await page
    .getByRole('status')
    .filter({ hasText: 'proof.pdf uploaded' })
    .waitFor({ state: 'attached' });
}

async function checkFocusRing(target) {
  const ring = await target.evaluate(node => {
    const css = getComputedStyle(node);
    return {
      style: css.outlineStyle,
      offset: css.outlineOffset,
      visible: css.outlineColor !== css.backgroundColor
    };
  });
  assert.deepEqual(ring, { style: 'dotted', offset: '-2px', visible: true });
}

async function checkData(page, rtl) {
  const table = page.getByRole('table', { name: 'Files' });
  const name = button(table, 'Name');
  const heading = table.getByRole('columnheader', { name: 'Name' });
  await name.press('Enter');
  await focused(name);
  assert.equal(await heading.getAttribute('aria-sort'), 'ascending');
  assert.equal(await table.getByRole('cell').first().textContent(), 'A.pdf');
  await page.keyboard.press('Space');
  assert.equal(await heading.getAttribute('aria-sort'), 'descending');
  assert.equal(await table.getByRole('cell').first().textContent(), 'B.pdf');

  const docs = page.getByRole('treeitem', { name: 'Documents' });
  await docs.press(rtl ? 'ArrowLeft' : 'ArrowRight');
  assert.equal(await docs.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press(rtl ? 'ArrowLeft' : 'ArrowRight');
  const proofs = page.getByRole('treeitem', { name: 'Proofs' });
  await focused(proofs);
  await page.keyboard.press('Enter');
  assert.equal(await proofs.getAttribute('aria-selected'), 'true');
  await checkFocusRing(proofs.locator('.kit95-tree-text'));
  await page.keyboard.press('ArrowDown');
  await focused(page.getByRole('treeitem', { name: 'Pictures' }));
  await page.keyboard.press('d');
  await focused(docs);
  await page.keyboard.press(rtl ? 'ArrowRight' : 'ArrowLeft');
  assert.equal(await docs.getAttribute('aria-expanded'), 'false');
  assert.equal(await proofs.count(), 0);
}

async function check(browser, rtl) {
  const page = await browser.newPage({
    serviceWorkers: 'block',
    viewport: { width: rtl ? 320 : 360, height: 720 },
    forcedColors: rtl ? 'active' : 'none'
  });
  const errors = [];
  try {
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => errors.push(request.url()));
    const origin = 'https://kit95.test';
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === '/')
        return route.fulfill({ contentType: 'text/html', body: html });
      const path = assets.get(url.pathname);
      if (!path) return route.abort();
      return route.fulfill({ path });
    });
    await page.goto(origin);
    if (rtl)
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl';
      });
    assert.equal(
      await page.evaluate(() => matchMedia('(forced-colors: active)').matches),
      rtl
    );
    assert.equal(
      await page.evaluate(
        () =>
          [...document.styleSheets].filter(sheet => sheet.cssRules.length)
            .length
      ),
      styles.length,
      'A packaged stylesheet did not load'
    );
    await page.evaluate(mount, modules);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      ),
      'Controls overflow the viewport'
    );
    assert.deepEqual(errors, []);
    await checkForm(page, rtl);
    await checkPopups(page, rtl);
    await checkFiles(page);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      ),
      'The transfer queue overflows the viewport'
    );
    await checkData(page, rtl);
    const main = page.getByRole('tab', { name: 'Main' });
    const notes = page.getByRole('tab', { name: 'Notes' });
    const memo = page.getByRole('textbox', { name: 'Memo' });
    await main.press(rtl ? 'ArrowLeft' : 'ArrowRight');
    await focused(notes);
    await page.waitForURL('**/#notes');
    await memo.fill('unfinished');
    await page.evaluate(() => window.unlinkTab());
    await focused(memo);
    assert.equal(await notes.getAttribute('type'), 'button');
    assert.equal(await memo.inputValue(), 'unfinished');
    await notes.press('Home');
    await focused(main);
    await notes.locator('span').click();
    assert.equal(await memo.inputValue(), 'unfinished');
    assert.ok(await memo.isVisible());
    const pages = page.getByRole('spinbutton', { name: 'Pages' });
    await pages.fill('7');
    await page.evaluate(() => {
      window.commits = [];
    });
    assert.ok(await page.evaluate(() => window.wrapNumber()));
    assert.equal(await pages.inputValue(), '7');
    assert.deepEqual(await page.evaluate(() => window.commits), []);
    await pages.blur();
    assert.deepEqual(await page.evaluate(() => window.commits), [7]);
    assert.ok(
      await page.evaluate(() => window.dispose()),
      'Destroy left controls mounted'
    );
    assert.deepEqual(errors, []);
  } catch (error) {
    throw new Error(
      browser.browserType().name() +
        ' ' +
        (rtl ? 'RTL' : 'LTR') +
        ' ' +
        errors.join(' '),
      { cause: error }
    );
  } finally {
    await page.close();
  }
}

// A component loaded later can bring its own copy of the default button CSS.
async function checkButtonOrder(browser) {
  const page = await browser.newPage();
  try {
    const css = name =>
      readFileSync(join(directory, entries['./' + name + '.css']), 'utf8');
    const [full, after, before] = await page.evaluate(
      ([full, defaults]) => {
        const sheet = document.createElement('style');
        document.head.append(sheet);
        const buttons = [];
        for (const variant of ['default', 'flat', 'raised', 'thin', 'menu']) {
          for (const state of ['normal', 'active', 'primary', 'disabled']) {
            const button = document.createElement('button');
            button.className = 'kit95-button';
            button.dataset.variant = variant;
            if (state === 'disabled') button.disabled = true;
            else if (state !== 'normal') button.dataset[state] = '';
            document.body.append(button);
            buttons.push(button);
          }
        }
        return [full, full + defaults, defaults + full].map(text => {
          sheet.textContent = text;
          return buttons.map(button => {
            const base = getComputedStyle(button);
            const edge = getComputedStyle(button, '::before');
            return [
              base.borderTop,
              base.background,
              base.color,
              edge.borderTop,
              edge.boxShadow
            ];
          });
        });
      },
      [css('button'), css('button-default')]
    );
    assert.deepEqual(after, full, 'Later button defaults changed a variant');
    assert.deepEqual(before, full, 'Earlier button defaults changed a variant');
  } finally {
    await page.close();
  }
}

const failures = [];
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch(
    engine === chromium && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    const results = await Promise.allSettled([
      check(browser, false),
      check(browser, true),
      checkButtonOrder(browser)
    ]);
    for (const result of results)
      if (result.status === 'rejected') failures.push(result.reason);
    if (results.every(result => result.status === 'fulfilled'))
      console.log(
        engine.name() +
          ' passed ' +
          controls.length +
          ' DOM controls at 360px LTR and 320px RTL with forced colors'
      );
  } finally {
    await browser.close();
  }
}
if (failures.length)
  throw new AggregateError(failures, 'Control interactions failed');
