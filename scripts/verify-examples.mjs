import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';

import { checkAssets, checkRequests, timeKey } from './control-budgets.mjs';
import { extractTarGz, runPackageManagerAsync } from './portable.mjs';
import { runChecks } from './run-checks.mjs';

const examples = {
  html: [],
  react: ['react', 'react-dom'],
  vue: ['vue'],
  solid: ['solid-js'],
  svelte: ['svelte'],
  angular: ['@angular/core']
};

function checkPeers(directory, expected) {
  // Resolve from the installed package, where pnpm links optional peers.
  const require = createRequire(
    realpathSync(join(directory, 'node_modules/kit95/package.json'))
  );
  const peers = [...Object.values(examples).flat(), 'styled-components'];
  for (const peer of peers) {
    if (expected.includes(peer)) require.resolve(peer);
    else
      assert.throws(
        () => require.resolve(peer),
        { code: 'MODULE_NOT_FOUND' },
        `Unexpected peer ${peer}`
      );
  }
}

async function checkValue(input, expected) {
  // Angular can commit a controlled value on the next animation frame.
  await input
    .page()
    .waitForFunction(
      ([field, value]) => field.value === value,
      [await input.elementHandle(), expected]
    );
  const values = await input.evaluate(field => [
    field.value,
    field.validity.valid,
    new FormData(field.form).get(field.name)
  ]);
  assert.deepEqual(values, [expected, true, expected]);
}

async function checkNumbers(page, name) {
  const html = name === 'html';
  const input = page
    .locator(html ? '#amount' : 'input[step="2"][max="5"]:visible')
    .first();
  const control = page.locator('.kit95-number-input').filter({ has: input });
  await checkValue(input, html ? '0' : '4');
  const display = await control
    .locator('.kit95-number-input__field')
    .evaluate(element => getComputedStyle(element).display);
  assert.equal(display, 'flex', 'NumberInput CSS did not load');
  await control.getByRole('button', { name: 'Increment' }).click();
  await checkValue(input, html ? '1' : '4');
  await control.getByRole('button', { name: 'Decrement' }).click();
  await checkValue(input, html ? '0' : '2');
  await input.press('ArrowUp');
  assert.equal(
    await input.evaluate(field => getComputedStyle(field).outlineStyle),
    'dotted',
    'NumberInput needs a visible keyboard focus indicator'
  );
  await checkValue(input, html ? '1' : '4');
  if (html) {
    await input.evaluate(field => field.form.reset());
    await checkValue(input, '0');
    return;
  }
  await input.press('ArrowUp');
  await checkValue(input, '4');

  const fine = page.locator('input[step="0.001"]:visible');
  await fine.press('ArrowUp');
  await checkValue(fine, '0.001');
  await fine.evaluate(field => field.form.reset());
  // Svelte's example uses controlled values without an onreset handler.
  await checkValue(fine, name === 'svelte' ? '0.001' : '0');
}

async function checkTabs(page) {
  const selected = page.getByRole('tab', { selected: true }).first();
  assert.ok(
    await selected.evaluate(
      tab =>
        tab.matches('.kit95-tabs .kit95-tab') &&
        ['flex', 'inline-flex'].includes(getComputedStyle(tab).display)
    ),
    'Tabs classes or styles are missing'
  );
  const before = await selected.textContent();
  await selected.press('ArrowRight');
  const focused = page.locator('[role="tab"][aria-selected="true"]:focus');
  assert.notEqual(await focused.textContent(), before);
  await focused.press('ArrowLeft');
  assert.equal(await focused.textContent(), before);
}

async function checkPrintTabs(page) {
  const tabs = page.getByRole('tablist', { name: 'Print settings' });
  const selected = name => tabs.getByRole('tab', { name, selected: true });
  const panel = page.getByRole('tabpanel');
  const general = selected('General');
  const paper = selected('Paper');
  await general.waitFor();
  assert.ok(await tabs.getByRole('tab', { name: 'Print' }).isDisabled());
  assert.equal(await panel.innerText(), 'Print ticket.svg in color.');
  assert.ok(
    await general.evaluate(
      tab =>
        tab.matches('.kit95-tabs .kit95-tab') &&
        ['flex', 'inline-flex'].includes(getComputedStyle(tab).display)
    )
  );
  await general.press('ArrowRight');
  await paper.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('ArrowLeft');
  await general.and(page.locator(':focus')).waitFor();
  await general.press('End');
  await paper.and(page.locator(':focus')).waitFor();
  assert.equal(
    await paper.getAttribute('aria-controls'),
    await panel.getAttribute('id')
  );
  assert.equal(
    await panel.getAttribute('aria-labelledby'),
    await paper.getAttribute('id')
  );
  assert.equal(await panel.innerText(), 'A4, portrait orientation.');
  assert.ok(
    await panel.evaluate(
      el => el.matches('.kit95-tab-body') && el.tabIndex === 0
    )
  );
  await page.keyboard.press('Tab');
  await panel.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Shift+Tab');
  await paper.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Home');
  await general.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('ArrowRight');
  await paper.and(page.locator(':focus')).waitFor();
}

async function checkCopies(page) {
  const input = page.getByRole('spinbutton', { name: 'Copies' });
  await checkValue(input, '2');
  assert.equal(
    await page
      .locator('.kit95-number-input__field')
      .evaluate(node => getComputedStyle(node).display),
    'flex'
  );
  await input.press('ArrowUp');
  await checkValue(input, '4');
  assert.equal(
    await input.evaluate(field => getComputedStyle(field).outlineStyle),
    'dotted'
  );
  await input.press('ArrowUp');
  await checkValue(input, '4');
  await page.getByRole('button', { name: 'Decrement', exact: true }).click();
  await checkValue(input, '2');
  const stepEvents = await input.evaluateHandle(field => {
    const form = field.form;
    const events = [];
    const record = event => {
      if (event.target === field)
        events.push([
          event.type,
          event.composed,
          new FormData(form).get(field.name)
        ]);
    };
    form.addEventListener('input', record);
    form.addEventListener('change', record);
    return () => {
      form.removeEventListener('input', record);
      form.removeEventListener('change', record);
      return events;
    };
  });
  const increment = page.getByRole('button', {
    name: 'Increment',
    exact: true
  });
  await increment.click();
  await checkValue(input, '4');
  await increment.click();
  assert.deepEqual(await stepEvents.evaluate(read => read()), [
    ['input', true, '4'],
    ['change', false, '4']
  ]);
  await stepEvents.dispose();
  await checkValue(input, '4');

  // Native form reads and validation can happen before a framework rerenders.
  const submit = field => {
    const form = field.form;
    let value = null;
    const record = event => {
      event.preventDefault();
      value = new FormData(form).get(field.name);
    };
    form.addEventListener('submit', record);
    form.requestSubmit();
    form.removeEventListener('submit', record);
    return value;
  };
  assert.equal(await input.evaluate(submit), '4');
  await input.evaluate(field => {
    const form = field.form;
    form.addEventListener('reset', event => event.preventDefault(), {
      once: true
    });
    form.reset();
  });
  await checkValue(input, '4');
  assert.equal(await input.evaluate(submit), '4');
  await input.fill('3');
  assert.ok(await input.evaluate(field => field.validity.stepMismatch));
  assert.equal(await input.evaluate(submit), null);
  await input.fill('');
  assert.ok(await input.evaluate(field => field.validity.valueMissing));
  assert.equal(await input.evaluate(submit), null);
  assert.deepEqual(
    await input.evaluate(field => {
      field.form.reset();
      return [field.checkValidity(), new FormData(field.form).get(field.name)];
    }),
    [true, '2']
  );
  await checkValue(input, '2');
  await input.press('ArrowDown');
  await checkValue(input, '0');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await checkValue(input, '2');
}

async function checkPeople(page) {
  const input = page.getByRole('combobox', { name: 'Find a person' });
  const selected = page.getByRole('option', { selected: true });
  const focus = page.locator(':focus');
  await input.fill('Sam');
  await page.getByRole('option', { name: /Design/ }).waitFor();
  await input.press('ArrowDown');
  await selected.waitFor();
  assert.equal(
    await selected.getAttribute('id'),
    await input.getAttribute('aria-activedescendant')
  );

  // Send an ordinary Enter between composition events, as some IMEs do.
  await input.dispatchEvent('compositionstart');
  await page.keyboard.press('Enter');
  await input.dispatchEvent('compositionend');
  await selected.filter({ hasText: 'Design' }).waitFor();
  assert.equal(await input.inputValue(), 'Sam');
  assert.equal(
    await page.getByRole('button', { name: /Remove Sam/ }).count(),
    0
  );
  await input.and(focus).waitFor();
  await page.keyboard.press('Enter');
  const remove = page.getByRole('button', {
    name: 'Remove Sam Lee',
    exact: true
  });
  await remove.waitFor();

  // The second person shares a name. Verify identity before and after removal.
  await input.fill('Sam');
  await page.getByRole('option', { name: /Legal/ }).waitFor();
  await input.press('ArrowUp');
  await selected.filter({ hasText: 'Legal' }).waitFor();
  await page.keyboard.press('Enter');
  const legal = page.getByRole('button', {
    name: /Remove Sam.*s\.lee@example/
  });
  await legal.waitFor();
  await input.press('Backspace');
  await legal.and(focus).waitFor();
  await page.keyboard.press('Enter');
  await remove.and(focus).waitFor();

  const presence = page.getByRole('region', { name: 'Working here' });
  await presence.getByRole('button', { expanded: false }).press('Enter');
  await presence.getByText('Alan Park').waitFor();
  const refresh = presence.getByRole('button', { name: 'Refresh presence' });
  await refresh.press('Enter');
  await presence.getByText('Only you are here', { exact: true }).waitFor();
  await refresh.and(focus).waitFor();
  await remove.waitFor();
}

export async function checkControls(page) {
  const button = name => page.getByRole('button', { name });
  const filters = page.locator('.kit95-filter-bar');
  for (const selector of [
    '.kit95-filter-bar',
    '.kit95-version-compare',
    '.kit95-token-field__well',
    '.kit95-presence-group'
  ]) {
    const style = await page.locator(selector).evaluate(el => {
      const css = getComputedStyle(el);
      return {
        display: css.display,
        themed: Boolean(css.getPropertyValue('--kit95-material').trim())
      };
    });
    assert.deepEqual(style, { display: 'flex', themed: true }, selector);
  }
  await filters.getByText('2 of 3 files', { exact: true }).waitFor();
  await button(/Owner, Me, remove filter/i).press('Enter');
  await filters.getByText('3 files', { exact: true }).waitFor();
  const add = button(/Add filter/);
  assert.ok(await add.evaluate(el => el.matches(':focus')));
  await page.keyboard.press('Enter');
  const field = page.getByRole('combobox', { name: 'Field' });
  await field.waitFor();
  assert.ok(await field.evaluate(el => el.matches(':focus')));
  await page.keyboard.press('Escape');
  await add.and(page.locator(':focus')).waitFor();

  await page.keyboard.press('Enter');
  await page.getByRole('combobox', { name: 'Value' }).press('End');
  await button('Apply').press('Enter');
  await filters.getByText('1 of 3 files', { exact: true }).waitFor();
  assert.equal(await page.locator('.files').innerText(), 'map.svg');

  const slider = page.getByRole('slider');
  const end = slider.and(page.locator('[aria-valuetext^="100%"]'));
  await slider.press('End');
  await end.and(page.locator(':focus')).waitFor();
  await button('Describe changes').press('Enter');
  const change = page.getByText(/raises the ticket price/);
  await change.waitFor();
  await checkPeople(page);
  await checkPrintTabs(page);
  await checkCopies(page);

  // Remounting closes local disclosures and retains the app state.
  await button('Hide controls').press('Enter');
  await filters.waitFor({ state: 'detached' });
  await page.locator('input[name=copies]').waitFor({ state: 'detached' });
  await page
    .getByRole('tablist', { includeHidden: true })
    .waitFor({ state: 'detached' });
  await page
    .locator('.kit95-token-field, .kit95-presence-group')
    .first()
    .waitFor({ state: 'detached' });
  await page.locator('input[type="range"]').waitFor({ state: 'detached' });
  await button('Show controls').press('Enter');
  await button(/Owner, Ada, remove filter/i).waitFor();
  await checkValue(page.getByRole('spinbutton', { name: 'Copies' }), '2');
  await page.getByRole('tab', { name: 'Paper', selected: true }).waitFor();
  await end.waitFor();
  await button('Remove Sam Lee').waitFor();
  await page.getByText('Only you are here', { exact: true }).waitFor();
  await button('Refresh presence').press('Enter');
  await page
    .getByRole('region', { name: 'Working here' })
    .getByRole('button', { expanded: false })
    .waitFor();
  assert.equal(await change.isVisible(), false);
  await slider.press('Home');
  await slider.and(page.locator('[aria-valuetext^="0%"]')).waitFor();
}

async function checkPrintLayout(page) {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
  });
  const paper = page.getByRole('tab', { name: 'Paper', selected: true });
  await paper.press('ArrowRight');
  await page
    .getByRole('tab', { name: 'General', selected: true })
    .and(page.locator(':focus'))
    .waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    ),
    'Print settings overflow at 320px'
  );
  await page.emulateMedia({ forcedColors: 'active' });
  const copies = page.getByRole('spinbutton', { name: 'Copies' });
  await copies.press('ArrowUp');
  await checkValue(copies, '4');
  assert.equal(
    await copies.evaluate(field => getComputedStyle(field).outlineStyle),
    'solid'
  );
  // Forced colors can turn the transparent sides of CSS triangles into blocks.
  const icon = page.locator('.kit95-number-input__icon--up');
  assert.equal(
    await icon.evaluate(el => getComputedStyle(el).borderLeftColor),
    'rgba(0, 0, 0, 0)'
  );
}

async function checkFirstFrame(page) {
  await page.getByRole('tab', { name: 'General', selected: true }).focus();
  await timeKey(page, 'ArrowRight', 'Paper', 1);
  await timeKey(page, 'ArrowLeft', 'General', 1);
  await page.getByRole('spinbutton', { name: 'Copies' }).focus();
  await timeKey(page, 'ArrowUp', '4', 1);
  await timeKey(page, 'ArrowDown', '2', 1);
  await page.getByRole('slider').focus();
  await timeKey(page, 'ArrowRight', '51', 1, 'versionCompare');
  await timeKey(page, 'ArrowLeft', '50', 1, 'versionCompare');
}

async function checkBrowser(browser, dist, check, budgetName) {
  const requests = [];
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  // Serve only the production files. No server, dev middleware or downloads.
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== 'http://example.test') {
      errors.push(route.request().url());
      return route.abort();
    }
    const path = join(dist, pathname === '/' ? 'index.html' : pathname);
    requests.push(path);
    return route.fulfill({ path });
  });
  await page.goto('http://example.test/');
  assert.deepEqual(errors, []);
  const initial = requests.length;
  if (budgetName) await checkFirstFrame(page);
  await check(page);
  assert.deepEqual(errors, []);
  if (budgetName) {
    checkRequests(budgetName, initial, requests.length);
    checkAssets(
      budgetName,
      requests.map(path => readFileSync(path))
    );
  }
  await page.close();
}

export async function verifyExamples(archive, directory) {
  // Preserve the examples' locked file:../.. dependency, with only files
  // from the tarball available to install. Each gets its own node_modules.
  mkdirSync(directory);
  extractTarGz(archive, directory, { strip: 1 });
  cpSync(
    join(import.meta.dirname, '..', 'examples/shared'),
    join(directory, 'examples/shared'),
    { recursive: true }
  );
  // Start the Angular compiler early so smaller apps can finish alongside it.
  const order = Object.keys(examples).reverse();
  await runChecks(order, async name => {
    const peers = examples[name];
    console.log(`Checking packed ${name} example`);
    const cwd = join(directory, 'examples', name);
    cpSync(join(import.meta.dirname, '..', 'examples', name), cwd, {
      recursive: true,
      filter: file =>
        !['.angular', 'node_modules', 'dist'].includes(basename(file))
    });
    const run = (...args) => runPackageManagerAsync('pnpm', args, { cwd });
    await run('install', '--frozen-lockfile');
    checkPeers(cwd, peers);
    await run('run', 'typecheck');
    await run('run', 'build');
    await run('run', 'build:controls');
  });

  const require = createRequire(join(directory, 'examples/html/package.json'));
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : { channel: 'chrome' }
  );
  try {
    for (const name of Object.keys(examples)) {
      console.log(`Checking ${name} in Chromium`);
      const dist = join(directory, 'examples', name, 'dist');
      const output = name === 'angular' ? 'browser' : '';
      await checkBrowser(browser, join(dist, output), async page => {
        await checkNumbers(page, name);
        await checkTabs(page);
      });
      await checkBrowser(
        browser,
        join(dist, 'controls', output),
        async page => {
          await checkControls(page);
          await checkPrintLayout(page);
        },
        name
      );
    }
  } finally {
    await browser.close();
  }
}
