import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';
import { catalog } from './catalog-examples.mjs';
import { checkControls } from './verify-examples.mjs';

assert.ok(
  process.argv[2],
  'Pass the directory used to build the adapter playground.'
);
const sharedApps = ['angular', 'vue', 'solid', 'svelte'];
const examples = resolve(process.argv[2], 'examples');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const root = join(import.meta.dirname, '../playground-dist');
const files = new Map([['/', readFileSync(join(root, 'index.html'))]]);
for (const name of readdirSync(root, { recursive: true })) {
  if (/\.(css|js|woff2|html|txt)$/.test(name))
    files.set('/' + name.split(sep).join('/'), readFileSync(join(root, name)));
}

async function checkInstructions(frame) {
  const hint = frame.locator('#instructions');
  assert.equal(await hint.isVisible(), false);
  await frame.getByRole('link', { name: 'Show instructions' }).click();
  await hint.waitFor({ state: 'visible', timeout: 2500 });
  assert.equal(await hint.evaluate(node => node.matches(':focus')), true);
  assert.equal(await hint.innerText(), 'Choose a folder, then press Save.');
}

async function checkHeading(page, name) {
  const title = page.getByRole('heading', {
    level: 1,
    name: name + ' example',
    exact: true
  });
  assert.equal(await title.count(), 1, name);
}

async function checkComparison(page, sample) {
  const range = sample.getByRole('slider');
  const status = sample.locator('.kit95-version-compare [aria-live="polite"]');
  // Count what the page sends to the live region. A reader can combine or repeat it.
  const messages = await status.evaluateHandle(node => {
    const values = [];
    const observer = new MutationObserver(records => {
      for (const record of records)
        for (const child of record.addedNodes) values.push(child.textContent);
    });
    observer.observe(node, { childList: true });
    return { values, observer };
  });
  const focused = node => node.matches(':focus');
  const press = key => page.keyboard.press(key);
  async function checkValue(value) {
    await sample
      .locator(`[aria-valuetext="${value}% local, ${100 - value}% shared"]`)
      .waitFor({ state: 'attached' });
    assert.equal(await range.inputValue(), String(value));
  }
  await sample
    .getByRole('button', { name: 'Shared', exact: true })
    .press('Tab');
  for (const [key, value] of [
    ['ArrowRight', 51],
    ['ArrowLeft', 50]
  ]) {
    await press(key);
    await checkValue(value);
    assert.ok(await range.evaluate(focused));
    assert.equal(await status.textContent(), '');
  }
  const expected = [];
  for (const { name, values } of [
    { name: 'Decrease', values: [45, 40] },
    { name: 'Increase', values: [45, 50] }
  ]) {
    const button = sample.getByRole('button', {
      name: name + ' local reveal by 5%'
    });
    await press('Tab');
    for (const value of values) {
      await press('Space');
      await checkValue(value);
      assert.ok(await button.evaluate(focused));
      const message = value + '% local';
      assert.equal(await status.textContent(), message);
      expected.push(message);
    }
  }
  await range.press('ArrowRight');
  await checkValue(51);
  assert.equal(await status.textContent(), '');
  assert.deepEqual(
    await messages.evaluate(({ observer, values }) => {
      observer.disconnect();
      return values;
    }),
    expected
  );
  await messages.dispose();
}

async function checkNestedKeys(page, url) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url);
  const button = name => page.getByRole('button', { name, exact: true });
  const press = key => page.keyboard.press(key);
  const buttonSize = () =>
    button('Save settings').evaluate(el => [el.offsetWidth, el.offsetHeight]);
  await page.evaluate(() => document.fonts.ready);
  const original = await buttonSize();
  await button('Examples').click();
  await button('Narrow (320px)').click();
  const opener = button('Open as modal dialog');
  await opener.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Share access' });
  const input = dialog.getByRole('combobox', { name: 'Find a person' });
  await dialog.locator('[role="combobox"]:focus').waitFor();
  await input.fill('sam');
  const suggestions = dialog.getByRole('listbox', {
    name: 'Directory suggestions'
  });
  await suggestions.waitFor();
  await press('Escape');
  await suggestions.waitFor({ state: 'hidden' });
  assert.equal(await input.inputValue(), 'sam');
  const close = button('Close share access');
  await close.focus();
  await press('Control+k');
  const palette = page.getByRole('dialog', { name: /Run \/ Command/ });
  const filter = palette.getByRole('combobox', { name: 'Filter commands' });
  await palette.locator('[role="combobox"]:focus').waitFor();
  await press('Tab');
  assert.ok(
    await button('Close command palette').evaluate(el => el.matches(':focus'))
  );
  await press('Shift+Tab');
  assert.ok(await filter.evaluate(el => el.matches(':focus')));
  await filter.fill('Theme token inspector');
  await press('Enter');
  const drawer = page.getByRole('dialog', { name: /Theme token inspector/ });
  await drawer.locator(':focus').waitFor();
  await press('Escape');
  await dialog.locator('[aria-label="Close share access"]:focus').waitFor();
  assert.equal(await input.inputValue(), 'sam');
  await press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await opener.and(page.locator(':focus')).waitFor();

  for (const [view, heading] of [
    ['Themes', 'Theme studio'],
    ['Docs', 'Docs and setup'],
    ['Workbench', 'Component workbench']
  ]) {
    await button(view).click();
    await page.getByRole('heading', { name: heading, exact: true }).waitFor();
  }
  // CSS loaded with Examples must not change buttons on an earlier screen.
  assert.deepEqual(await buttonSize(), original);
}

async function checkPreferences(page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  const button = page.getByRole('button', {
    name: 'Accessibility',
    exact: true
  });
  const dialog = page.getByRole('dialog', { name: 'Accessibility' });
  const focused = node => node.matches(':focus');
  const example = page.getByRole('combobox', { name: 'Component example' });
  const frame = page.frameLocator('iframe');
  const link = page.getByRole('link', { name: 'Open in new tab' });
  await button.waitFor();
  await page.keyboard.press('Tab');
  assert.ok(
    await page
      .getByRole('button', { name: 'Skip to main content' })
      .evaluate(focused)
  );
  await page.keyboard.press('Enter');
  assert.ok(await page.locator('.pg-main').evaluate(focused));
  await page.getByRole('button', { name: 'Adapters', exact: true }).click();
  await example.selectOption('version-compare');
  const range = frame.getByRole('slider');
  await range.press('ArrowRight');
  assert.equal(await range.inputValue(), '51');
  assert.match(
    await link.getAttribute('href'),
    /version-compare\.html#example$/
  );
  await button.press('Enter');
  const strong = dialog.getByRole('checkbox', { name: /stronger/ });
  await strong.waitFor();
  assert.ok(await strong.evaluate(focused));
  await page.keyboard.press('Space');
  await dialog.getByRole('checkbox', { name: /Reduce motion/ }).press('Space');
  await dialog.getByRole('checkbox', { name: /Start new tabs/ }).press('Space');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.ok(await button.evaluate(focused));
  assert.match(await link.getAttribute('href'), /version-compare\.html$/);
  assert.equal(await range.inputValue(), '51');
  await range.press('ArrowLeft');
  assert.equal(
    await frame
      .locator('.kit95-slider')
      .evaluate(n => getComputedStyle(n).outlineWidth),
    '3px'
  );
  await example.selectOption('progress-bar');
  const progress = frame.getByRole('progressbar');
  const duration = () =>
    progress.evaluate(root => {
      root.removeAttribute('data-variant');
      return getComputedStyle(
        root.querySelector('.kit95-progress-bar__value'),
        '::after'
      ).transitionDuration;
    });
  await frame
    .locator('html[data-component="progress-bar"][data-kit95-reduced-motion]')
    .waitFor({ state: 'attached' });
  assert.equal(await duration(), '0s');
  await example.selectOption('hourglass');
  const image = frame.locator('.kit95-hourglass > span');
  const size = () =>
    image.evaluate(n => getComputedStyle(n).backgroundImage.length);
  await frame
    .locator('html[data-kit95-reduced-motion]')
    .waitFor({ state: 'attached' });
  const still = await size();
  assert.ok(still > 100);
  await button.press('Enter');
  await dialog.getByRole('checkbox', { name: /Reduce motion/ }).press('Space');
  await dialog.getByRole('button', { name: 'Done' }).press('Enter');
  await frame
    .locator('html[data-kit95-reduced-motion]')
    .waitFor({ state: 'detached' });
  assert.ok((await size()) > still);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await frame
    .locator('html[data-kit95-reduced-motion]')
    .waitFor({ state: 'attached' });
  assert.equal(await size(), still);
  await page.reload();
  await page.setViewportSize({ width: 320, height: 480 });
  await button.press('Enter');
  assert.ok(await strong.isChecked());
  assert.equal(
    await dialog.getByRole('checkbox', { name: /Start new tabs/ }).isChecked(),
    false
  );
  assert.ok(await dialog.evaluate(n => n.scrollWidth <= n.clientWidth));
  await dialog.getByRole('button', { name: 'Restore defaults' }).press('Enter');
  assert.equal(await strong.isChecked(), false);
  assert.ok(
    await page
      .locator('html')
      .evaluate(n => n.hasAttribute('data-kit95-reduced-motion'))
  );
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page
    .locator('html[data-kit95-reduced-motion]')
    .waitFor({ state: 'detached' });
}

async function checkDownloads(page, origin) {
  const paths = [];
  page.on('request', request => paths.push(new URL(request.url()).pathname));
  for (const { slug, name } of catalog.filter(sample => sample.offline)) {
    const path = '/catalog/offline/' + slug + '.html';
    await page.goto(origin + path);
    assert.deepEqual(paths.splice(0), [path]);
    assert.equal(await page.locator('script').count(), 0);
    assert.ok(
      await page.locator('style').evaluate(node => node.sheet.cssRules.length)
    );
    await checkHeading(page, name);
    const control = page.locator('app-root .kit95-' + slug).first();
    assert.ok(await control.isVisible(), slug);
    assert.ok(
      await page
        .locator('html')
        .evaluate(node => node.scrollWidth <= node.clientWidth),
      slug
    );
    const input = page.locator('input');
    if (slug === 'anchor') {
      await checkInstructions(page);
    } else if (slug === 'date-picker') {
      const date = page.getByLabel('Print date');
      assert.equal(await date.inputValue(), '1995-08-24');
      await date.fill('2000-02-29');
      assert.equal(await date.inputValue(), '2000-02-29');
    } else if (slug === 'number-input') {
      const copies = page.getByRole('spinbutton', { name: 'Copies' });
      await copies.press('ArrowUp');
      assert.equal(await copies.inputValue(), '3');
      assert.equal(await page.getByRole('button').count(), 0);
    } else if (slug === 'select') {
      const paper = page.getByRole('combobox', { name: 'Paper' });
      assert.equal(await paper.inputValue(), 'a4');
      await paper.selectOption('letter');
      assert.equal(await paper.inputValue(), 'letter');
    } else if (slug === 'tabs') {
      await page.getByRole('link', { name: 'Paper' }).press('Enter');
      await page.locator('#paper-panel:target').waitFor();
      assert.equal(
        await page.locator('#paper-panel').innerText(),
        'A4, portrait.'
      );
    } else if (slug === 'tree-view') {
      const folder = page.locator('summary');
      const file = page.getByText('Letter.txt');
      await file.waitFor();
      await folder.press('Enter');
      await file.waitFor({ state: 'hidden' });
      await folder.press('Enter');
      await file.waitFor();
    } else if (slug === 'text-input') {
      await input.fill('Offline.txt');
      assert.equal(await input.inputValue(), 'Offline.txt');
    } else if (slug === 'radio' || slug === 'checkbox') {
      await page.locator('label').first().click();
      assert.equal(await input.isChecked(), slug === 'radio');
    } else if (slug === 'slider') {
      await input.press('ArrowRight');
      assert.equal(await input.inputValue(), '45');
      await input.press('End');
      assert.equal(await input.inputValue(), '100');
    } else if (slug === 'color-input') {
      await input.fill('#336699');
      assert.equal(await input.inputValue(), '#336699');
    } else if (slug === 'scrollview') {
      const area = page.getByRole('region', { name: 'Project notes' });
      await area.press('PageDown');
      const deadline = Date.now() + 2500;
      while (
        Date.now() < deadline &&
        !(await area.evaluate(node => node.scrollTop))
      ) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      assert.ok(await area.evaluate(node => node.scrollTop > 0));
    } else if (slug === 'table') {
      await page.getByRole('cell', { name: 'Letter.txt' }).waitFor();
    }
  }
}

async function checkReference(browser, url) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 720 }
  });
  const page = await context.newPage();
  const errors = [];
  const paths = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => paths.push(new URL(request.url()).pathname));
  page.setDefaultTimeout(7500);
  const target = new URL('/reference.html', url).href;
  try {
    await page.goto(target);
    assert.deepEqual(paths, ['/reference.html']);
    assert.equal(
      await page.locator('#adapter-demo option').count(),
      catalog.length + 2
    );
    const focused = node => node.matches(':focus');
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('#skip').evaluate(focused));
    await page.keyboard.press('Enter');
    assert.ok(await page.locator('#adapter-demo').evaluate(focused));
    await page.getByRole('button', { name: /Slider/ }).click();
    const slider = page.frameLocator('iframe').getByRole('slider');
    await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(), '45');
    assert.deepEqual(paths.slice(1), ['/catalog/offline/slider.html']);
    const access = page.getByRole('button', { name: 'Accessibility' });
    const settings = page.getByRole('dialog', { name: 'Accessibility' });
    await access.press('Enter');
    assert.ok(await page.locator('#strongFocus').evaluate(focused));
    assert.ok(
      await settings.evaluate(node => node.scrollWidth <= node.clientWidth)
    );
    for (const id of [
      'strongFocus',
      'reduceMotion',
      'startAtExample',
      'quietStatus',
      'longAlerts'
    ]) {
      await page.locator('#' + id).press('Space');
    }
    await page.keyboard.press('Escape');
    await settings.waitFor({ state: 'hidden' });
    assert.ok(await access.evaluate(focused));
    assert.equal(await slider.inputValue(), '45');
    await slider.press('ArrowRight');
    const frame = page.frameLocator('iframe');
    assert.equal(
      await frame
        .locator('.kit95-slider')
        .evaluate(n => getComputedStyle(n).outlineWidth),
      '3px'
    );
    await frame
      .locator('html[data-kit95-reduced-motion]')
      .waitFor({ state: 'attached' });
    assert.deepEqual(paths.slice(1), ['/catalog/offline/slider.html']);
    await page.getByRole('button', { name: 'Reset example' }).click();
    await page.waitForFunction(
      () =>
        document
          .querySelector('iframe')
          ?.contentDocument?.querySelector('input')?.value === '40'
    );
    await page.locator('#app').selectOption({ label: 'Angular' });
    await page.waitForURL(/Angular\/static\/slider/);
    await page.locator('#adapter-demo').selectOption('date-picker');
    await frame.getByLabel('Print date').waitFor();
    await page.locator('#prefer').selectOption('live');
    const calendar = page
      .frameLocator('iframe[title="Angular DatePicker"]')
      .locator('.kit95-date-picker')
      .first();
    await calendar.waitFor();
    await frame
      .locator('html[data-kit95-reduced-motion] #pg-focus')
      .waitFor({ state: 'attached' });
    assert.match(
      await page.locator('#open').getAttribute('href'),
      /date-picker\.html$/
    );
    await page.locator('#file').selectOption({ label: 'CSS' });
    await page.waitForFunction(
      text => document.querySelector('textarea').value === text,
      files
        .get('/catalog/styles/date-picker.css.txt')
        .toString()
        .replaceAll('\r\n', '\n')
    );
    assert.ok(
      await page
        .locator('html')
        .evaluate(node => node.scrollWidth <= node.clientWidth)
    );
    await page.goBack();
    await frame.getByLabel('Print date').waitFor();
    await page.goBack();
    await slider.waitFor();
    await page.goForward();
    await frame.getByLabel('Print date').waitFor();
    await page.goForward();
    await calendar.waitFor();
    await page.reload();
    await calendar.waitFor();
    await page.locator('#message[aria-live="off"]').waitFor();
    await access.press('Enter');
    assert.ok(await page.locator('#longAlerts').isChecked());
    await page.locator('#done').press('Enter');
    assert.ok(await access.evaluate(focused));

    const full = await context.newPage();
    full.setDefaultTimeout(7500);
    try {
      await full.goto(url);
      await full
        .getByRole('button', { name: 'Accessibility', exact: true })
        .click();
      const strong = full.getByRole('checkbox', { name: /stronger/ });
      assert.ok(await strong.isChecked());
      await full.getByRole('button', { name: 'Restore defaults' }).click();
      await page.locator('html:not([data-kit95-reduced-motion])').waitFor();
      assert.match(
        await page.locator('#open').getAttribute('href'),
        /date-picker\.html#example$/
      );
      await access.press('Enter');
      await page.locator('#strongFocus').press('Space');
      await full.waitForFunction(
        () => document.querySelector('dialog[open] input')?.checked
      );
      await page.locator('#reset').press('Enter');
      assert.ok(!(await page.locator('#strongFocus').isChecked()));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.locator('#system').waitFor();
      await frame
        .locator('html[data-kit95-reduced-motion]')
        .waitFor({ state: 'attached' });
    } finally {
      await full.close();
    }
    await page.keyboard.press('Escape');
    await settings.waitFor({ state: 'hidden' });
    const first = paths.length;
    await page
      .getByRole('combobox', { name: 'Preview', exact: true })
      .selectOption('source');
    await page.waitForURL(/Angular\/source\/date-picker/);
    await page
      .getByRole('textbox', {
        name: 'Source for catalog/angular/source/DatePicker.ts'
      })
      .waitFor();
    await page.locator('#copy:enabled').waitFor();
    await page.locator('#app').selectOption({ label: 'React' });
    await page.waitForURL(/React\/source\/date-picker/);
    await page
      .getByRole('textbox', {
        name: 'Source for catalog/react/source/DatePicker.js'
      })
      .waitFor();
    await page.locator('#copy:enabled').waitFor();
    assert.equal(await page.locator('iframe').count(), 0);
    assert.deepEqual(paths.slice(first), [
      '/catalog/angular/source/DatePicker.ts.txt',
      '/catalog/react/source/DatePicker.js.txt'
    ]);
    await page.locator('#file').selectOption({ label: 'CSS' });
    await page.locator('#copy:enabled').waitFor();
    const start = paths.length;
    await page.getByRole('button', { name: 'Run example' }).press('Enter');
    const grid = frame.getByRole('grid', { name: 'August 1995' });
    await grid.waitFor();
    assert.ok(await page.locator('#restart').evaluate(focused));
    assert.ok(paths.slice(start).includes('/catalog/react/date-picker.html'));
    assert.equal(
      paths.slice(start).filter(path => path.endsWith('.txt')).length,
      0
    );
    assert.equal(await page.locator('#file').inputValue(), 'CSS');
    await frame.getByRole('combobox', { name: 'Month' }).selectOption('1');
    await frame.getByRole('grid', { name: 'January 1995' }).waitFor();
    await page.getByRole('button', { name: 'Reset example' }).press('Enter');
    await grid.waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'Run example' }).waitFor();
    assert.equal(await page.locator('iframe').count(), 0);

    await page
      .getByRole('button', { name: 'Copy file' })
      .and(page.locator(':enabled'))
      .waitFor();
    const mark = paths.length;
    await page.locator('#adapter-demo').selectOption('artwork');
    await page
      .getByRole('textbox', {
        name: 'Source for sources/react/controls/main.tsx'
      })
      .waitFor();
    await page
      .getByRole('button', { name: 'Copy file' })
      .and(page.locator(':enabled'))
      .waitFor();
    await page
      .locator('#file')
      .selectOption({ label: 'react/controls/index.html' });
    await page
      .getByRole('button', { name: 'Copy file' })
      .and(page.locator(':enabled'))
      .waitFor();
    assert.equal(
      await page.locator('#source').inputValue(),
      readFileSync(
        join(examples, 'react/controls/index.html'),
        'utf8'
      ).replaceAll('\r\n', '\n')
    );
    assert.deepEqual(paths.slice(mark), [
      '/sources/react/controls/main.tsx.txt',
      '/sources/react/controls/index.html.txt'
    ]);
    await page.getByRole('button', { name: 'Run example' }).press('Enter');
    await page
      .frameLocator('iframe[title="React Artwork"]')
      .getByRole('tab', { name: 'General' })
      .waitFor();
    await page.locator('#app').selectOption({ label: 'Vue' });
    await page.getByRole('button', { name: 'Run example' }).waitFor();
    assert.equal(await page.locator('iframe').count(), 0);
    await page
      .getByRole('textbox', { name: 'Source for sources/vue/src/Artwork.vue' })
      .waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
  const offline = await browser.newPage({ javaScriptEnabled: false });
  try {
    await offline.goto(target);
    assert.equal(
      await offline.getByRole('link').count(),
      catalog.filter(sample => sample.offline).length
    );
  } finally {
    await offline.close();
  }
}

async function check(browser) {
  const server = await serve(files, 'gzip');
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 }
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const previewRequests = () =>
    server.requests.filter(
      r =>
        r.url.startsWith('/adapters/') ||
        (r.url.startsWith('/catalog/js/') &&
          !r.url.startsWith('/catalog/js/react-'))
    );
  const selected = name =>
    page.getByRole('tab', { name, selected: true, exact: true });
  const field = page.getByRole('combobox', { name: 'Example file' });
  const frame = page.frameLocator('iframe');
  try {
    await page.goto(server.url);
    const open = page.getByRole('button', { name: 'Adapters', exact: true });
    await open.waitFor();
    assert.deepEqual(previewRequests(), []);
    await open.click();
    const theme = page.getByRole('combobox', { name: 'Select theme' });
    const themeKeys = await theme
      .locator('option')
      .evaluateAll(nodes => nodes.map(n => n.value));
    const exported = readdirSync(join(examples, '../dist/themes'))
      .filter(file => file !== 'all.css' && file.endsWith('.css'))
      .map(file => file.slice(0, -4));
    assert.deepEqual(themeKeys.toSorted(), exported.toSorted());
    const material = root =>
      root.evaluate(element =>
        getComputedStyle(element).getPropertyValue('--kit95-material').trim()
      );
    const currentMaterial = () => material(page.locator('.pg-theme').first());
    await selected('HTML').focus();
    for (const name of ['HTML', 'React', 'Vue', 'Angular', 'Solid', 'Svelte']) {
      if (name !== 'HTML') await page.keyboard.press('ArrowRight');
      await selected(name).waitFor();
      const slug = name.toLowerCase();
      await page
        .frameLocator('iframe[title="' + name + ' Artwork"]')
        .getByRole('tab', { name: 'General' })
        .waitFor();
      const assets = previewRequests().splice(-3);
      assert.equal(assets.length, 3);
      if (sharedApps.includes(slug)) {
        assert.equal(assets[0].url, '/adapters/' + slug + '/index.html');
        const scripts = assets.slice(1).map(asset => asset.url);
        assert.ok(scripts.some(url => url.startsWith('/catalog/js/artwork-')));
        assert.ok(
          scripts.some(url => url.startsWith('/catalog/js/' + slug + '-'))
        );
      } else {
        assert.ok(
          assets.every(r => r.url.startsWith('/adapters/' + slug + '/'))
        );
      }
      const paths = await field
        .locator('option')
        .evaluateAll(nodes => nodes.map(el => el.value));
      for (const path of paths) {
        await field.focus();
        await field.selectOption(path);
        assert.ok(await field.evaluate(node => node.matches(':focus')));
        const source = page.getByRole('textbox', {
          name: 'Source for ' + path
        });
        await page
          .getByRole('button', { name: 'Copy file' })
          .and(page.locator(':enabled'))
          .waitFor();
        assert.equal(
          await source.inputValue(),
          readFileSync(join(examples, path), 'utf8').replaceAll('\r\n', '\n')
        );
      }
      await frame.getByRole('tab', { name: 'General' }).press('ArrowRight');
      await frame.getByRole('tab', { name: 'Paper', selected: true }).waitFor();
      const copies = frame.getByRole('spinbutton', { name: 'Copies' });
      await copies.fill('3');
      const original = await material(frame.locator('html'));
      await theme.selectOption('tokyoDark');
      const changed = await material(frame.locator('html'));
      assert.notEqual(changed, original);
      assert.equal(changed, await currentMaterial());
      assert.equal(await copies.inputValue(), '3');
      assert.equal(
        await frame.getByRole('tab', { name: 'Paper', selected: true }).count(),
        1
      );
      await theme.selectOption('original');
      assert.equal(await material(frame.locator('html')), original);
      await selected(name).focus();
    }
    assert.equal(previewRequests().length, 18);
    await page.getByRole('button', { name: 'Restart app' }).click();
    await frame.getByRole('tab', { name: 'General', selected: true }).waitFor();
    await page.setViewportSize({ width: 320, height: 760 });
    assert.ok(
      await page
        .locator('.pg-main')
        .evaluate(node => node.scrollWidth <= node.clientWidth)
    );
    const catalogFiles = new Set(
      server.requests.map(r => r.url).filter(url => url.startsWith('/catalog/'))
    );
    // The shell preloads React. Each other shared app adds its entry and runtime.
    assert.equal(catalogFiles.size, 1 + 2 * sharedApps.length);
    for (const { url } of previewRequests()) catalogFiles.delete(url);
    assert.equal(catalogFiles.size, 1);
    assert.match([...catalogFiles][0], /^\/catalog\/js\/react-[\w-]+\.js$/);
    const example = page.getByRole('combobox', { name: 'Component example' });
    assert.equal(await example.locator('option').count(), catalog.length + 2);
    await example.selectOption('ticket');
    const ticket = page.frameLocator('iframe[title="Print ticket"]');
    const job = ticket.getByRole('textbox', { name: 'Job name' });
    await job.fill('Test print');
    await theme.selectOption('tokyoDark');
    assert.equal(await job.inputValue(), 'Test print');
    assert.equal(
      await material(ticket.locator('html')),
      await currentMaterial()
    );
    await theme.selectOption('original');
    const save = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download HTML' }).click();
    const file = await save;
    assert.equal(file.suggestedFilename(), 'ticket.html');
    assert.deepEqual(
      readFileSync(await file.path()),
      files.get('/ticket.html')
    );
    await page
      .getByRole('textbox', { name: 'Source for html/ticket.mjs' })
      .waitFor();
    await page
      .getByRole('button', { name: 'Copy file' })
      .and(page.locator(':enabled'))
      .waitFor();
    assert.equal(
      await page
        .getByRole('textbox', { name: 'Source for html/ticket.mjs' })
        .inputValue(),
      readFileSync(join(examples, 'html/ticket.mjs'), 'utf8').replaceAll(
        '\r\n',
        '\n'
      )
    );
    const offline = await browser.newPage({
      javaScriptEnabled: false,
      viewport: { width: 320, height: 740 }
    });
    try {
      offline.setDefaultTimeout(7500);
      const paths = [];
      offline.on('request', request =>
        paths.push(new URL(request.url()).pathname)
      );
      await offline.goto(server.url + '/ticket.html');
      await offline.getByRole('link', { name: 'Paper', exact: true }).click();
      assert.equal(new URL(offline.url()).hash, '#paper');
      await offline.getByRole('table', { name: 'Documents' }).waitFor();
      const count = offline.getByRole('spinbutton', { name: 'Copies' });
      const size = offline.getByRole('combobox', { name: 'Size' });
      const duplex = offline.getByRole('checkbox', {
        name: 'Print on both sides'
      });
      const landscape = offline.getByRole('radio', { name: 'Landscape' });
      const color = offline.getByLabel('Color', { exact: true });
      const density = offline.getByRole('slider', { name: 'Density' });
      await density.press('Home');
      await color.fill('#ce0020');
      assert.equal(await density.inputValue(), '0');
      assert.equal(await color.inputValue(), '#ce0020');
      await count.fill('9');
      await size.selectOption('Letter');
      await offline.getByText('Print on both sides', { exact: true }).click();
      await offline.getByText('Landscape', { exact: true }).click();
      assert.equal(await count.inputValue(), '9');
      assert.equal(await size.inputValue(), 'Letter');
      assert.equal(await landscape.isChecked(), true);
      assert.equal(await duplex.isChecked(), false);
      await offline.getByRole('button', { name: 'Reset' }).click();
      assert.equal(await density.inputValue(), '70');
      assert.equal(await color.inputValue(), '#008080');
      assert.equal(await count.inputValue(), '2');
      assert.equal(await size.inputValue(), 'A4');
      assert.equal(await duplex.isChecked(), true);
      assert.equal(await landscape.isChecked(), false);
      assert.equal(await offline.locator('script').count(), 0);
      assert.deepEqual(paths, ['/ticket.html']);
      assert.ok(
        await offline
          .locator('html')
          .evaluate(node => node.scrollWidth <= node.clientWidth)
      );
      await checkDownloads(offline, server.url);
    } finally {
      await offline.close();
    }
    const useStatic = page.getByRole('checkbox', {
      name: 'Prefer static HTML'
    });
    await page.getByText('Prefer static HTML', { exact: true }).click();
    assert.equal(await useStatic.isChecked(), true);
    const start = server.requests.length;
    await example.selectOption('checkbox');
    const sampleFrame = page.frameLocator(
      'iframe[title="Static HTML Checkbox"]'
    );
    const check = sampleFrame.getByRole('checkbox', { name: 'Print in color' });
    await check.waitFor({ state: 'attached' });
    assert.deepEqual(
      server.requests.slice(start).map(request => request.url),
      ['/catalog/offline/checkbox.html']
    );
    await sampleFrame.getByText('Print in color').click();
    assert.equal(await check.isChecked(), false);
    await theme.selectOption('original');
    assert.equal(await check.isChecked(), false);
    await page.getByRole('button', { name: 'Reset example' }).click();
    await sampleFrame.locator('input:checked').waitFor({ state: 'attached' });
    assert.equal(
      await page.getByRole('tablist', { name: 'Framework' }).count(),
      0
    );
    const samplePath = 'catalog/offline/checkbox.html';
    const downloadFile = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download HTML' }).click();
    const sampleFile = await downloadFile;
    assert.equal(sampleFile.suggestedFilename(), 'checkbox.html');
    assert.deepEqual(
      readFileSync(await sampleFile.path()),
      files.get('/' + samplePath)
    );
    await field.selectOption(samplePath);
    const sourceFile = page.getByRole('textbox', {
      name: 'Source for ' + samplePath
    });
    await page
      .getByRole('button', { name: 'Copy file' })
      .and(page.locator(':enabled'))
      .waitFor();
    assert.equal(
      await sourceFile.inputValue(),
      files
        .get('/' + samplePath)
        .toString()
        .replaceAll('\r\n', '\n')
    );
    await example.selectOption('anchor');
    await checkInstructions(
      page.frameLocator('iframe[title="Static HTML Anchor"]')
    );
    await example.selectOption('tabs');
    await page
      .frameLocator('iframe[title="Static HTML Tabs"]')
      .getByRole('link', { name: 'General' })
      .waitFor();
    await example.selectOption('button');
    await frame.getByRole('button', { name: 'Save draft' }).waitFor();
    await page.getByText('Prefer static HTML', { exact: true }).click();
    assert.equal(await useStatic.isChecked(), false);
    await example.selectOption('artwork');
    await frame.getByRole('tab', { name: 'General' }).waitFor();
    if (process.argv.includes('--catalog'))
      await page.setViewportSize({ width: 1366, height: 900 });
    const subset = process.argv.includes('--catalog')
      ? catalog
      : catalog.filter(({ slug }) =>
          [
            'button',
            'date-picker',
            'tabs',
            'token-field',
            'tree-view',
            'version-compare'
          ].includes(slug)
        );
    const frameworkTabs = page.getByRole('tablist', { name: 'Framework' });
    assert.ok(
      await frameworkTabs.evaluate(
        node => node.scrollWidth <= node.clientWidth
      ),
      'Framework tabs scroll horizontally'
    );
    await theme.selectOption('highContrast');
    await example.selectOption('button');
    for (const name of ['HTML', 'React', 'Vue', 'Angular', 'Solid', 'Svelte']) {
      const app = name.toLowerCase();
      await page.getByRole('tab', { name, exact: true }).click();
      for (const entry of subset) {
        await example.selectOption(entry.slug);
        if (files.has('/kits/index.html')) {
          const link = page.getByRole('link', {
            name: 'Compare kits',
            exact: true
          });
          assert.equal(
            await link.getAttribute('href'),
            './kits/index.html#' + entry.slug + '/' + app + '/all'
          );
        }
        const sample = page.frameLocator(
          'iframe[title="' + name + ' ' + entry.name + '"]'
        );
        const mount = sample
          .locator(
            'html[data-component="' +
              entry.slug +
              '"] app-root .kit95-' +
              entry.slug
          )
          .first();
        await mount.waitFor({ state: 'attached' });
        await checkHeading(sample, entry.name);
        assert.equal(await sample.locator('main#example').count(), 1);
        assert.ok(
          (
            await page
              .getByRole('link', { name: 'Open original' })
              .getAttribute('href')
          ).endsWith('/' + entry.slug + '.html#example')
        );
        const styles = await mount.evaluate(node =>
          Array.from(
            node.ownerDocument.styleSheets,
            sheet => sheet.href && new URL(sheet.href).pathname
          ).filter(Boolean)
        );
        assert.deepEqual(styles, ['/catalog/styles/' + entry.slug + '.css']);
        const sizes = page.locator('.pg-adapter-sizes:visible strong');
        await sizes.first().waitFor();
        const expected = await mount.evaluate(node => {
          const data = node.ownerDocument.documentElement.dataset;
          return [data['gzip'], data['br']].map(
            count => Number(count).toLocaleString('en-US') + ' B'
          );
        });
        assert.deepEqual(await sizes.allTextContents(), expected, entry.slug);
        const path = await field.inputValue();
        assert.ok(
          path.startsWith('catalog/' + app + '/source/' + entry.name + '.'),
          path
        );
        const text = page.getByRole('textbox', { name: 'Source for ' + path });
        await page
          .getByRole('button', { name: 'Copy file' })
          .and(page.locator(':enabled'))
          .waitFor();
        const code = await text.inputValue();
        assert.equal(
          code,
          readFileSync(join(root, path + '.txt'), 'utf8').replaceAll(
            '\r\n',
            '\n'
          )
        );
        assert.ok(code.includes('kit95/' + entry.slug + '/'));
        assert.ok(
          await mount.evaluate(
            node =>
              node.ownerDocument.documentElement.scrollWidth <=
              node.ownerDocument.documentElement.clientWidth
          ),
          name + ' ' + entry.slug + ' overflow'
        );
        assert.equal(
          await sample.locator('main > output').count(),
          code.includes('function report(') ? 1 : 0,
          name + ' ' + entry.slug
        );
        if (entry.slug === 'date-picker') {
          const month = sample.getByRole('combobox', { name: 'Month' });
          await month.selectOption({ label: 'February' });
          const day = sample.getByRole('button', { name: /February 24, 1995/ });
          await day.press('PageDown');
          assert.equal(await month.inputValue(), '3');
          await sample.getByRole('button', { name: 'OK', exact: true }).click();
          await sample.getByText('Selected 1995-03-24').waitFor();
          await sample.getByRole('button', { name: 'Cancel' }).click();
          await sample.getByText('Canceled.').waitFor();
        }
        if (entry.slug === 'version-compare')
          await checkComparison(page, sample);
        if (entry.slug === 'button') {
          await sample
            .getByRole('button', { name: 'Save draft' })
            .press('Enter');
          await sample.getByText('Draft saved locally.').waitFor();
          await sample
            .locator('html[data-kit95-theme="highContrast"]')
            .waitFor({ state: 'attached' });
          assert.equal(
            await material(sample.locator('html')),
            await currentMaterial()
          );
          await theme.selectOption('original');
          await sample.getByText('Draft saved locally.').waitFor();
          await theme.selectOption('highContrast');
          await field.selectOption('catalog/styles/button.css');
          await page
            .getByRole('textbox', {
              name: 'Source for catalog/styles/button.css'
            })
            .waitFor();
          await page
            .getByRole('button', { name: 'Copy file' })
            .and(page.locator(':enabled'))
            .waitFor();
        }
        if (entry.slug === 'tree-view') {
          const rows = sample.getByRole('treeitem');
          const file = rows.nth(1);
          // Simulate an inline editor in a custom row.
          await file.evaluate(node => {
            const input = node.ownerDocument.createElement('input');
            input.setAttribute('aria-label', 'Rename');
            node.append(input);
          });
          const editor = file.getByRole('textbox', { name: 'Rename' });
          await editor.click();
          await page.keyboard.type('ab');
          await page.keyboard.press('Home');
          await page.keyboard.type('c');
          assert.equal(await editor.inputValue(), 'cab');
          await page.keyboard.press('ArrowUp');
          assert.ok(await editor.evaluate(node => node.matches(':focus')));
          await file.press('ArrowUp');
          assert.ok(
            await rows.first().evaluate(node => node.matches(':focus'))
          );
        }
        if (entry.slug === 'tabs') {
          await sample
            .getByRole('tab', { name: 'General' })
            .press('ArrowRight');
          await sample
            .getByRole('tab', { name: 'Paper', selected: true })
            .waitFor();
        }
        if (entry.slug === 'token-field') {
          await sample.getByRole('combobox').fill('Ada');
          await sample.getByRole('option', { name: /Ada/ }).click();
          await sample
            .getByRole('button', { name: 'Remove Ada Perez' })
            .waitFor();
        }
      }
      console.log(
        browser.browserType().name(),
        app,
        subset.length,
        'component previews and sources'
      );
    }
    await example.selectOption('artwork');
    const artwork = await browser.newPage();
    artwork.setDefaultTimeout(7500);
    artwork.on('pageerror', error => errors.push(error.message));
    try {
      for (const app of sharedApps) {
        await artwork.goto(server.url + '/adapters/' + app + '/index.html');
        await checkControls(artwork);
      }
    } finally {
      await artwork.close();
    }
    await checkReference(browser, server.url);
    await frame.getByRole('tab', { name: 'General' }).waitFor();
    await checkPreferences(page);
    await checkNestedKeys(page, server.url);
    assert.deepEqual(errors, []);
    console.log(
      browser.browserType().name(),
      'checked six previews and their source files'
    );
  } finally {
    await page.close();
    server.close();
  }
}

for (const name of process.argv.includes('--all-browsers')
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium']) {
  const browser = await engines[name].launch(
    name === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
}
