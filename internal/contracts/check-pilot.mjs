import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

import { buildPilot } from './build-pilot.mjs';

const [directory, ...archives] = process.argv
  .slice(2)
  .filter(arg => arg !== '--all-browsers');
assert.ok(
  directory,
  'Pass the directory created by verify:package --examples.'
);
assert.ok(archives.length, 'Pass at least one other packed kit.');
const examples = resolve(directory, 'examples');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const apps = ['html', 'react', 'vue', 'angular', 'solid', 'svelte'];

// Sample all states in one frame so pointer and focus changes can't mask a leak.
function inspectStyles({ kits, orders }) {
  function sample(kit) {
    const form = document.getElementById(kit);
    const parts = [
      'window',
      'window-header',
      'button',
      'text-input',
      'tabs',
      'number-input__field',
      'select'
    ];
    const values = {};
    for (const part of parts) {
      const node = form.querySelector('.' + kit + '-' + part);
      if (!node) throw new Error('Missing ' + kit + '-' + part);
      const style = getComputedStyle(node);
      values[part] = [
        style.backgroundColor,
        style.backgroundImage,
        style.color,
        style.border,
        style.borderRadius,
        style.boxShadow,
        style.fontFamily,
        style.fontSize,
        style.minHeight,
        style.width,
        style.height
      ];
    }
    return values;
  }
  function enableOnly(id) {
    for (const sheet of document.styleSheets)
      sheet.disabled = sheet.ownerNode.dataset.kit !== id;
  }
  function all() {
    return Object.fromEntries(kits.map(kit => [kit, sample(kit)]));
  }
  enableOnly(null);
  const bare = all();
  const alone = {};
  for (const kit of kits) {
    enableOnly(kit);
    alone[kit] = sample(kit);
  }
  for (const sheet of document.styleSheets) sheet.disabled = false;
  const together = all();
  for (const node of Array.from(
    document.querySelectorAll('style[data-kit]')
  ).reverse())
    document.head.append(node);
  const reversed = all();
  const changed = {};
  for (const kit of kits) {
    const form = document.getElementById(kit);
    form.style.setProperty('--' + kit + '-material', '#010203');
    changed[kit] = all();
    form.removeAttribute('style');
  }
  // Check standalone sheets in both orders against the aggregate. Use
  // a small button since it overrides the common height on each control.
  const familyOrders = {};
  for (const [kit, variants] of Object.entries(orders)) {
    const sheet = document.querySelector('style[data-kit="' + kit + '"]');
    const original = sheet.textContent;
    const button = document.querySelector('#' + kit + ' .' + kit + '-button');
    const size = button.getAttribute('data-size');
    button.setAttribute('data-size', 'sm');
    familyOrders[kit] = variants.map(css => {
      sheet.textContent = css;
      return sample(kit);
    });
    sheet.textContent = original;
    if (size === null) button.removeAttribute('data-size');
    else button.setAttribute('data-size', size);
  }
  return { bare, alone, together, reversed, changed, familyOrders };
}

async function checkStyles(page, kits, orders) {
  const { bare, alone, together, reversed, changed, familyOrders } =
    await page.evaluate(inspectStyles, { kits, orders });
  for (const [kit, [forward, backward, all]] of Object.entries(familyOrders)) {
    assert.deepEqual(forward, backward, kit + ' depends on stylesheet order');
    assert.deepEqual(forward, all, kit + ' differs from controls.css');
  }
  assert.deepEqual(
    together,
    alone,
    'Styles changed when the kits loaded together'
  );
  assert.deepEqual(reversed, alone, 'Styles changed in reverse order');
  const captions = new Set();
  for (const kit of kits) {
    captions.add(JSON.stringify(alone[kit]['window-header']));
    for (const [part, style] of Object.entries(alone[kit]))
      assert.notDeepEqual(
        style,
        bare[kit][part],
        kit + ' missing styles for ' + part
      );
    assert.notDeepEqual(
      changed[kit][kit],
      alone[kit],
      kit + ' ignored its theme'
    );
    for (const other of kits)
      if (other !== kit) assert.deepEqual(changed[kit][other], alone[other]);
  }
  assert.equal(
    captions.size,
    kits.length,
    'Expected a distinct caption for each kit'
  );
}

function state(form) {
  return [
    Array.from(new FormData(form)),
    form.querySelector('[aria-selected=true]').textContent
  ];
}

const initial = [
  ['title', 'Report'],
  ['copies', '2'],
  ['paper', 'A4']
];

async function interact(page, kit, others) {
  const form = page.locator('#' + kit);
  const role = (role, name) => form.getByRole(role, { name, exact: true });
  const title = role('textbox', 'Title');
  const copies = role('spinbutton', 'Copies');
  const paper = role('combobox', 'Paper');
  assert.deepEqual(await form.evaluate(state), [initial, 'General']);
  assert.deepEqual(
    await paper.evaluate(select =>
      Array.from(select.children, group => [
        group.tagName,
        group.label,
        ...Array.from(group.children, option => [
          option.tagName,
          option.value,
          option.disabled
        ])
      ])
    ),
    [
      ['OPTGROUP', 'ISO', ['OPTION', 'A4', false], ['OPTION', 'A5', false]],
      ['OPTGROUP', 'US', ['OPTION', 'Letter', false], ['OPTION', 'Legal', true]]
    ]
  );
  const field = await title.elementHandle();
  await title.fill(kit);
  await copies.press('ArrowUp');
  assert.equal(await copies.inputValue(), '4');
  await role('button', 'Decrement').click();
  assert.equal(await copies.inputValue(), '2');
  await role('button', 'Increment').click();
  await paper.selectOption('Letter');

  await role('tablist', 'Printer').waitFor();
  assert.ok(await role('tab', 'Ink').isDisabled());
  await role('tab', 'General').press('ArrowRight');
  const layout = role('tab', 'Layout');
  await layout.and(page.locator(':focus[aria-selected=true]')).waitFor();
  const panel = role('tabpanel', 'Layout');
  assert.equal(await panel.innerText(), 'Portrait.');
  assert.equal(
    await panel.getAttribute('id'),
    await layout.getAttribute('aria-controls')
  );
  assert.equal(
    await panel.getAttribute('aria-labelledby'),
    await layout.getAttribute('id')
  );
  assert.ok(
    await title.evaluate((node, previous) => node === previous, field),
    'Draft input replaced'
  );
  await field.dispose();
  await form.evaluate(node => node.removeAttribute('data-saved'));
  await role('button', 'Apply').press('Enter');
  const edited = [
    ['title', kit],
    ['copies', '4'],
    ['paper', 'Letter']
  ];
  assert.deepEqual(
    await form.evaluate(node => JSON.parse(node.dataset.saved)),
    edited
  );
  for (const other of others) {
    assert.deepEqual(await page.locator('#' + other).evaluate(state), [
      initial,
      'General'
    ]);
  }
  await form.evaluate(node => {
    node.addEventListener('reset', event => event.preventDefault(), {
      once: true
    });
    node.reset();
  });
  assert.deepEqual(await form.evaluate(state), [edited, 'Layout']);
  await form.evaluate(node => node.reset());
  await layout.press('Home');
  await role('button', 'Save').waitFor();
  assert.deepEqual(await form.evaluate(state), [initial, 'General']);
}

// A native radio group can span two bundles. Check every ordered pair.
async function radioGroups(kits) {
  const modules = await Promise.all(kits.map(kit => import('/' + kit + '.js')));
  for (const first of modules) {
    for (const second of modules) {
      if (first === second) continue;
      const form = document.body.appendChild(document.createElement('form'));
      const host = () => form.appendChild(document.createElement('div'));
      const before = first.mountRadio(host(), {
        name: 'day',
        value: 'Monday',
        checked: true
      });
      const after = second.mountRadio(host(), {
        name: 'day',
        value: 'Tuesday',
        checked: false
      });
      form.querySelector('input[value="Tuesday"]').click();
      if (new FormData(form).get('day') !== 'Monday')
        throw new Error('Rejected radio selection cleared a field');
      before.destroy();
      after.destroy();
      form.remove();
    }
  }
}

async function check(browser, { app, kits, assets, orders }) {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body>'
      });
    if (!assets.has(pathname)) {
      errors.push('Unexpected request ' + pathname);
      return route.abort();
    }
    return route.fulfill({
      contentType: 'text/javascript',
      body: assets.get(pathname)
    });
  });
  await page.goto('http://example.test/');
  if (app === 'html') await page.evaluate(radioGroups, kits);
  const controls = new Map();
  for (const kit of kits) {
    const style = await page.addStyleTag({
      content: assets.get('/' + kit + '.css')
    });
    await style.evaluate((node, id) => {
      node.setAttribute('data-kit', id);
    }, kit);
    controls.set(
      kit,
      await page.evaluateHandle(async id => {
        const { mount } = await import('/' + id + '.js');
        const form = document.body.appendChild(document.createElement('form'));
        form.id = id;
        form.setAttribute('data-' + id + '-theme', 'original');
        form.onsubmit = event => {
          event.preventDefault();
          form.dataset.saved = JSON.stringify(Array.from(new FormData(form)));
        };
        return mount(form);
      }, kit)
    );
    await page
      .locator('#' + kit)
      .getByRole('button', { name: 'Save' })
      .waitFor();
  }
  const ids = await page
    .locator('form [id]')
    .evaluateAll(nodes =>
      nodes.map(node => [node.closest('form').id, node.id])
    );
  for (const [kit, id] of ids)
    assert.ok(id.startsWith(kit + '-'), 'Unexpected ID ' + id);
  assert.equal(
    new Set(ids.map(([, id]) => id)).size,
    ids.length,
    'Duplicate ID'
  );
  await checkStyles(page, kits, orders);
  for (const kit of kits)
    await interact(
      page,
      kit,
      kits.filter(other => other !== kit)
    );
  for (const [kit, destroy] of controls) {
    const old = await page.locator('#' + kit).evaluateHandle(form => {
      const field = form.querySelector('input[type=number]');
      const step = form.querySelector('[aria-label=Increment]');
      return () => {
        step.click();
        return field.value;
      };
    });
    await destroy.evaluate(dispose => dispose());
    await page
      .locator('#' + kit + ' [class^="' + kit + '-"]')
      .first()
      .waitFor({ state: 'detached' });
    assert.equal(
      await old.evaluate(read => read()),
      '2',
      'Detached stepper is still active'
    );
    controls.delete(kit);
    const survivor = controls.keys().next().value;
    if (survivor) await interact(page, survivor, []);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

const builds = new Map();
for (const app of apps)
  builds.set(app, await buildPilot(examples, app, archives));
const browsers = process.argv.includes('--all-browsers')
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
for (const name of browsers) {
  const browser = await engines[name].launch(
    name === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    for (const [app, build] of builds) {
      process.stdout.write(`${name} ${app} ${build.kits.join(', ')}\n`);
      await check(browser, build);
    }
  } finally {
    await browser.close();
  }
}
