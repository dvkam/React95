// Run against the six built Artwork examples left by verifyExamples.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const directory = process.argv[2];
assert.ok(
  directory,
  'Usage: node scripts/check-accessibility.mjs <packed examples directory> [--touch]'
);
const root = existsSync(join(directory, 'examples/html/package.json'))
  ? resolve(directory, 'examples')
  : resolve(directory);
const require = createRequire(join(root, 'html/package.json'));
const { chromium, firefox, webkit } = require('playwright-core');
const apps = ['html', 'react', 'solid', 'vue', 'svelte', 'angular'];

async function checkWidth(page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  );
  assert.ok(overflow <= 0, `Artwork exceeds the viewport by ${overflow}px`);
}

async function checkReference(source, name, target) {
  const id = await target.getAttribute('id');
  assert.ok(id, `Missing target id for ${name}`);
  assert.equal(await source.getAttribute(name), id);
}

async function checkComposition(target, key) {
  const keys = await target.evaluate(
    (node, key) =>
      [{ isComposing: true }, { keyCode: 229 }].map(init =>
        node.dispatchEvent(
          new KeyboardEvent('keydown', {
            key,
            bubbles: true,
            cancelable: true,
            ...init
          })
        )
      ),
    key
  );
  assert.deepEqual(keys, [true, true], 'A control consumed a composition key');
}

async function checkArtwork(page, rtl) {
  const role = (type, name) => page.getByRole(type, { name, exact: true });
  const button = name => role('button', name);
  const press = key => page.keyboard.press(key);
  // Only the keyboard may move focus. Using locator.press here would focus
  // its target first and conceal broken tab order or lost focus.
  async function move(target, key = 'Tab') {
    await press(key);
    await target.and(page.locator(':focus')).waitFor();
  }

  await role('heading', 'Artwork').waitFor();
  await button('Hide controls').waitFor();
  await checkWidth(page);
  await move(button('Hide controls'));
  await move(button('Owner, Me, remove filter'));
  const add = button(/Add filter/);
  await move(add, 'Enter');
  await move(role('combobox', 'Field'), 'Enter');
  await role('group', 'Add filter').waitFor();
  await checkWidth(page);
  await move(role('combobox', 'Operator'));
  await checkComposition(role('combobox', 'Operator'), 'Escape');
  assert.equal(await add.getAttribute('aria-expanded'), 'true');
  await move(role('combobox', 'Value'));
  await move(button('Apply'));
  await move(button('Cancel'));
  await move(add, 'Escape');
  assert.equal(await add.getAttribute('aria-expanded'), 'false');

  for (const price of [10, 12]) {
    await role('img', `Summer fair ticket, ${price} EUR`).waitFor();
  }
  await move(button('My copy'));
  await move(button('Equal split'));
  await move(button('Shared copy'));
  const range = role('slider', 'Reveal my copy versus shared copy');
  await move(range);
  await move(range, 'End');
  await range
    .and(page.locator('[aria-valuetext="100% my copy, 0% shared copy"]'))
    .waitFor();
  await move(button('Decrease my copy reveal by 5%'));
  await move(button('Increase my copy reveal by 5%'));
  const describe = button('Describe changes');
  await move(describe);
  await move(describe, 'Space');
  await page.getByText(/raises the ticket price/).waitFor();
  assert.equal(await describe.getAttribute('aria-expanded'), 'true');

  const roster = role('region', 'Working here');
  const show = roster.getByRole('button', { name: /more|people here/ });
  await move(show);
  await move(button('Show fewer'), 'Enter');
  await role('list', 'Working here roster').getByText('Alan Park').waitFor();
  await checkWidth(page);
  const refresh = button('Refresh presence');
  await move(refresh);
  await move(refresh, 'Enter');
  await roster
    .getByRole('status')
    .filter({ hasText: /Only you are here/ })
    .waitFor();

  const search = role('combobox', 'Find a person');
  await move(search);
  await page.keyboard.type('Sam');
  const list = role('listbox', 'Directory suggestions');
  await list.getByRole('option', { name: /Design/ }).waitFor();
  await list.getByRole('option', { name: /Legal/ }).waitFor();
  await checkReference(search, 'aria-controls', list);
  await move(search, 'ArrowDown');
  const selected = list.getByRole('option', { name: /Design/, selected: true });
  await selected.waitFor();
  await checkReference(search, 'aria-activedescendant', selected);
  await checkComposition(selected, 'Enter');
  assert.equal(await search.inputValue(), 'Sam');
  await checkWidth(page);
  await move(search, 'Enter');
  const remove = button('Remove Sam Lee');
  await remove.waitFor();
  await move(remove, 'Backspace');
  await move(search, 'Enter');
  await remove.waitFor({ state: 'detached' });

  const settings = role('tablist', 'Print settings');
  await settings.waitFor();
  assert.ok(await settings.getByRole('tab', { name: 'Print' }).isDisabled());
  const tab = name => settings.getByRole('tab', { name, selected: true });
  await move(tab('General'));
  await checkComposition(tab('General'), rtl ? 'ArrowLeft' : 'ArrowRight');
  assert.ok(await tab('General').evaluate(node => node.matches(':focus')));
  await move(tab('Paper'), rtl ? 'ArrowLeft' : 'ArrowRight');
  const panel = role('tabpanel', 'Paper');
  await move(panel);
  await checkReference(tab('Paper'), 'aria-controls', panel);
  await checkReference(panel, 'aria-labelledby', tab('Paper'));
  await move(tab('Paper'), 'Shift+Tab');
  await move(tab('General'), 'Home');
  await move(role('tabpanel', 'General'));

  const copies = role('spinbutton', 'Copies');
  await move(copies);
  await checkComposition(copies, 'ArrowUp');
  assert.equal(await copies.inputValue(), '2');
  await move(copies, 'ArrowUp');
  assert.equal(await copies.inputValue(), '4');
  assert.equal(
    await copies.evaluate(el => getComputedStyle(el).outlineStyle),
    rtl ? 'solid' : 'dotted'
  );
  await move(button('Increment'));
  await move(button('Decrement'));
  await move(button('Reset'));
  await press('Space');
  await page.waitForFunction(
    () => document.querySelector('input[name=copies]').value === '2'
  );
  await checkWidth(page);
}

async function checkTouch(page) {
  const role = (role, name) => page.getByRole(role, { name, exact: true });
  const button = name => role('button', name);
  async function target(node) {
    await node.scrollIntoViewIfNeeded();
    const box = await node.boundingBox();
    assert.ok(
      box && box.width >= 44 && box.height >= 44,
      (await node.evaluate(element => element.outerHTML.slice(0, 120))) +
        ' is smaller than 44px'
    );
    return node;
  }
  async function tap(node) {
    await (await target(node)).tap();
  }
  await role('heading', 'Artwork').waitFor();
  assert.ok(await page.evaluate(() => matchMedia('(pointer:coarse)').matches));
  const owner = button('Owner, Me, remove filter');
  await tap(owner);
  await owner.waitFor({ state: 'detached' });
  await tap(button('My copy'));
  const range = await target(
    role('slider', 'Reveal my copy versus shared copy')
  );
  await range.and(page.locator('[aria-valuetext^="100%"]')).waitFor();
  assert.equal(await range.inputValue(), '100');
  await tap(button('Decrease my copy reveal by 5%'));
  await range.and(page.locator('[aria-valuetext^="95%"]')).waitFor();
  assert.equal(await range.inputValue(), '95');
  await tap(button(/more|people here/));
  await button('Show fewer').waitFor();
  await checkWidth(page);

  const search = await target(role('combobox', 'Find a person'));
  await search.fill('Sam');
  await tap(role('option', /Design/));
  const remove = button('Remove Sam Lee');
  await tap(remove);
  await remove.waitFor({ state: 'detached' });
  await tap(role('tab', 'Paper'));
  await role('tabpanel', 'Paper').waitFor();
  await tap(role('tab', 'General'));
  await target(role('spinbutton', 'Copies'));
  await tap(button('Increment'));
  await page.waitForFunction(
    () => document.querySelector('input[name=copies]').value === '4'
  );
  await tap(button('Decrement'));
  await page.waitForFunction(
    () => document.querySelector('input[name=copies]').value === '2'
  );
  await checkWidth(page);
}

async function checkApp(browser, app, rtl, touch = false) {
  const dist = join(
    root,
    app,
    'dist/controls',
    app === 'angular' ? 'browser' : ''
  );
  const page = await browser.newPage({
    viewport: { width: rtl ? 320 : 360, height: 800 },
    hasTouch: touch
  });
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    const path = join(dist, pathname === '/' ? 'index.html' : pathname);
    if (origin !== 'http://example.test' || !existsSync(path)) {
      errors.push(route.request().url());
      return route.abort();
    }
    return route.fulfill({ path });
  });
  try {
    await page.goto('http://example.test/');
    assert.deepEqual(errors, []);
    if (rtl) {
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl';
      });
    }
    await page.emulateMedia({ forcedColors: rtl ? 'active' : 'none' });
    const forced = await page.evaluate(
      () => matchMedia('(forced-colors: active)').matches
    );
    assert.equal(forced, rtl, 'Unexpected forced-colors mode');
    if (touch) await checkTouch(page);
    else await checkArtwork(page, rtl);
    assert.deepEqual(errors, []);
  } catch (error) {
    const focus = await page
      .locator(':focus')
      .first()
      .evaluate(node => node.outerHTML, undefined, { timeout: 300 })
      .catch(() => 'none');
    throw new Error(
      `${browser.browserType().name()} ${app} ${rtl ? 'RTL' : 'LTR'} focus ${focus}. ${errors.join(' ')}`,
      { cause: error }
    );
  } finally {
    await page.close();
  }
}

const touch = process.argv.includes('--touch');
const failures = [];
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch(
    engine === chromium && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    for (const app of apps) {
      const results = await Promise.allSettled([
        checkApp(browser, app, false),
        checkApp(browser, app, true),
        ...(touch ? [checkApp(browser, app, true, true)] : [])
      ]);
      const failed = results.filter(result => result.status === 'rejected');
      if (failed.length) {
        for (const result of failed) {
          failures.push(result.reason);
          console.error(result.reason.message);
        }
        continue;
      }
      console.log(
        `${engine.name()} ${app} passed at 360px LTR and 320px RTL with forced colors${touch ? ' and touch' : ''}`
      );
    }
  } finally {
    await browser.close();
  }
}
if (failures.length)
  throw new AggregateError(failures, 'Artwork accessibility checks failed');
