import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, sep } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { comparisonCss } from '../apps/explorer/comparison.mjs';
import { serve } from '../examples/html/benchmark/http.mjs';
import { kitOptions } from '../internal/contracts/packed.mjs';
import { catalog } from './catalog-examples.mjs';

const { examples, values } = kitOptions({
  quick: { type: 'boolean' },
  sources: { type: 'boolean' },
  measure: { type: 'boolean' },
  brotli: { type: 'boolean' }
});
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const root = join(import.meta.dirname, '../playground-dist/kits');
// Exercise the deployed subdirectory. A root-only server hides requests
// that escape an embedded example's base URL.
const prefix = '/kits/';
const contents = new Map();
for (const item of readdirSync(root, {
  recursive: true,
  withFileTypes: true
})) {
  if (!item.isFile()) continue;
  const path = join(item.parentPath, item.name);
  contents.set(
    prefix +
      path
        .slice(root.length + 1)
        .split(sep)
        .join('/'),
    readFileSync(path)
  );
}
const encoding = values.brotli ? 'br' : 'gzip';
const notice = readFileSync(join(root, 'LICENSES.txt'), 'utf8');
for (const name of [
  'kit95',
  'kitxp',
  'kitvista',
  'kit2000',
  'react-dom',
  '@vue/runtime-core',
  '@angular/core',
  'svelte',
  'solid-js'
]) {
  assert.ok(notice.includes(name + '@'), 'Missing license for ' + name);
}
// A comparison must run the same code and styles as its standalone links.
const read = path => contents.get(prefix + path).toString('utf8');
for (const { slug } of catalog) {
  for (const app of ['html', 'react', 'vue', 'solid', 'svelte', 'angular']) {
    const { js, css, markup } = JSON.parse(read(app + '/' + slug + '.json'));
    for (const kit of Object.keys(markup)) {
      const entry = app + '/' + kit + '-' + slug;
      const script = read(entry + '.html').match(/src="\.\/([^"]+\.js)"/)[1];
      assert.equal(
        js.map(row => row[kit]).join(''),
        read(app + '/' + script),
        entry
      );
      assert.equal(
        comparisonCss(css, kit),
        read('styles/' + kit + '-' + slug + '.css'),
        entry
      );
    }
  }
}
const site = await serve(contents, encoding, undefined, { cacheAssets: true });
const url = site.url + prefix + 'index.html';
const kits = ['kit95', 'kit2000', 'kitxp', 'kitvista'];
const apps = ['html', 'react', 'vue', 'solid', 'svelte', 'angular'];
const cases = values.quick
  ? catalog.filter(control =>
      ['window', 'date-picker', 'number-input', 'presence-group'].includes(
        control.slug
      )
    )
  : catalog;
const names = values['all-browsers']
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
const errors = [];

function watch(page) {
  page.setDefaultTimeout(15000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (!response.ok()) errors.push(response.status() + ' ' + response.url());
  });
  page.on('request', req => {
    if (!req.url().startsWith(site.url + prefix))
      errors.push('Request outside Kit Explorer ' + req.url());
  });
}
async function ready(page, app, slug, expected = kits) {
  try {
    await page.waitForFunction(
      ({ app, slug, expected }) => {
        const frames = [...document.querySelectorAll('iframe')];
        return (
          frames.length === expected.length &&
          frames.every((frame, i) => {
            const kit = expected[i];
            const doc = frame.contentDocument;
            return (
              doc?.querySelector('html')?.dataset.app === app &&
              doc.documentElement.dataset.family === slug &&
              doc.querySelector('app-root [class*="' + kit + '-"]')
            );
          })
        );
      },
      { app, slug, expected }
    );
  } catch (err) {
    console.error(
      app,
      slug,
      errors,
      page.frames().map(frame => frame.url())
    );
    throw err;
  }
  await page.waitForFunction(() =>
    [...document.querySelectorAll('iframe')].every(frame => {
      const doc = frame.contentDocument;
      return (
        doc.documentElement.scrollHeight <= doc.documentElement.clientHeight + 1
      );
    })
  );
  assert.deepEqual(errors, []);
}

function sizes() {
  const failures = [];
  for (const frame of document.querySelectorAll('iframe')) {
    const doc = frame.contentDocument;
    const kit = frame.closest('section').dataset.kit;
    if (doc.querySelectorAll('h1').length !== 1)
      failures.push([frame.title, 'Missing example heading']);
    const theme = doc.documentElement.getAttribute('data-' + kit + '-theme');
    const material = frame.contentWindow
      .getComputedStyle(doc.body)
      .getPropertyValue('--' + kit + '-material');
    const width = doc.documentElement.clientWidth;
    if (
      !theme ||
      !material.trim() ||
      doc.documentElement.scrollWidth > width + 1
    )
      failures.push([
        frame.title,
        theme,
        material,
        width,
        doc.documentElement.scrollWidth
      ]);
  }
  return failures;
}

async function print(page, kit) {
  const window = page.frameLocator('[data-kit="' + kit + '"] iframe');
  const field = window.getByRole('spinbutton', { name: 'Copies' });
  const paper = window.getByLabel('Paper size', { exact: true });
  await paper.selectOption('Letter');
  await window.getByRole('button', { name: 'Increment' }).click();
  assert.equal(await field.inputValue(), '3');
  const send = window.getByRole('button', { name: 'Print', exact: true });
  const reset = window.getByRole('button', { name: 'Reset' });
  for (const action of [send, reset]) {
    const { width } = await action.boundingBox();
    assert.ok(width >= 75, kit + ' dialog action is only ' + width + 'px wide');
  }
  await send.click();
  assert.equal(
    await window.locator('output').textContent(),
    'Preview: 3 × Letter'
  );
  await reset.click();
  await window.getByRole('button', { name: 'Close print window' }).click();
  await window.getByRole('button', { name: 'Open print settings' }).click();
  assert.equal(await paper.inputValue(), 'A4');
  assert.equal(await field.inputValue(), '2');
}

async function checkFocusRing(visible, label) {
  const ring = await visible.evaluate(node => {
    const style = getComputedStyle(node);
    return [
      style.outlineWidth,
      style.outlineStyle,
      style.outlineColor,
      style.boxShadow
    ];
  });
  assert.deepEqual(ring.slice(0, 3), ['3px', 'solid', 'rgb(0, 0, 0)'], label);
  assert.match(ring[3], /rgb\(255, 255, 255\).*6px/, label + ' ' + ring[3]);
}

async function settings(browser) {
  const page = await browser.newPage({
    reducedMotion: 'no-preference',
    viewport: { width: 1280, height: 800 }
  });
  const prefs = 'kit95.playground.accessibility';
  try {
    watch(page);
    await page.goto(url + '#window/html/all');
    await ready(page, 'html', 'window');
    await page.evaluate(
      key =>
        localStorage.setItem(
          key,
          JSON.stringify({ quietStatus: true, longAlerts: true })
        ),
      prefs
    );
    await page.reload();
    await ready(page, 'html', 'window');
    const versions = JSON.parse(await page.locator('#versions').textContent());
    assert.deepEqual(Object.keys(versions).sort(), [...kits].sort());
    await page.locator('#guide').click();
    assert.ok(
      (await page.locator('#install').innerText()).includes(
        'kit95-' + versions.kit95 + '.tgz'
      )
    );
    assert.equal(await page.locator('#startAtExample').isChecked(), true);
    await page.locator('#strongFocus').check();
    await page.locator('#reduceMotion').check();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'guide');
    const saved = await page.evaluate(
      key => JSON.parse(localStorage.getItem(key)),
      prefs
    );
    assert.deepEqual(saved, {
      strongFocus: true,
      reduceMotion: true,
      startAtExample: true,
      quietStatus: true,
      longAlerts: true
    });
    await page.reload();
    await ready(page, 'html', 'window');
    await page.waitForFunction(() =>
      [...document.querySelectorAll('iframe')].every(frame => {
        const kit = frame.closest('section').dataset.kit;
        const doc = frame.contentDocument;
        return (
          doc.documentElement.hasAttribute('data-' + kit + '-reduced-motion') &&
          doc
            .getElementById('pg-focus')
            ?.textContent.includes('.' + kit + '-slider')
        );
      })
    );
    const xp = page.frameLocator('[data-kit="kitxp"] iframe');
    const field = xp.getByRole('spinbutton', { name: 'Copies' });
    await field.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await field.evaluate(node => {
      node.focus();
      if (getComputedStyle(node).outlineWidth !== '3px')
        throw Error('Missing focus outline');
    });
    const selection = page.locator('[data-kit="kitxp"] .source');
    for (const high of [false, true]) {
      if (high) await page.locator('.contrast').click();
      await selection.click();
      await page.locator('#copy:enabled').waitFor();
      const open = page.locator('#open');
      const path = await open.getAttribute('href');
      assert.ok(path.endsWith(high ? '#example-contrast' : '#example'), path);
      const [tab] = await Promise.all([
        page.context().waitForEvent('page'),
        open.click()
      ]);
      try {
        await tab.waitForLoadState();
        assert.equal(await tab.locator('main:target').count(), 1);
        assert.equal(
          await tab.locator('html').getAttribute('data-kitxp-theme'),
          high ? 'highContrast' : 'original'
        );
        await tab.waitForFunction(
          () =>
            document.getElementById('pg-focus') &&
            document.documentElement.hasAttribute('data-kitxp-reduced-motion')
        );
        await tab.getByRole('spinbutton').waitFor();
        await tab.evaluate(
          key =>
            localStorage.setItem(
              key,
              JSON.stringify({
                strongFocus: false,
                reduceMotion: false,
                startAtExample: false
              })
            ),
          prefs
        );
        await page.waitForFunction(() => !document.getElementById('pg-focus'));
        const pass = await open.getAttribute('href');
        assert.equal(
          new URL(pass, url).href,
          site.url +
            prefix +
            'html/kitxp-window.html' +
            (high ? '#contrast' : '')
        );
        await tab.evaluate(
          ({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)),
          { key: prefs, saved }
        );
        await page.waitForFunction(() => !!document.getElementById('pg-focus'));
      } finally {
        await tab.close();
      }
      await page.keyboard.press('Escape');
    }
    await page.locator('#guide').click();
    await page.locator('#reduceMotion').uncheck();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#reduceMotion:disabled:checked').waitFor();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('#reduceMotion:enabled:not(:checked)').waitFor();
    await page.keyboard.press('Escape');
    for (const [family, selector, visible] of [
      ['button', 'button', 'button'],
      ['color-input', 'input[type=color]', '[class$="-color-input"]'],
      ['file-drop-field', 'input[type=file]', 'input[type=file] + span']
    ]) {
      await page.evaluate(family => {
        location.hash = family + '/html/all/contrast';
      }, family);
      await ready(page, 'html', family);
      await page.waitForFunction(() =>
        [...document.querySelectorAll('iframe')].every(frame => {
          const doc = frame.contentDocument;
          return (
            doc.getElementById('theme')?.sheet && doc.getElementById('pg-focus')
          );
        })
      );
      for (const kit of kits) {
        const sample = page.frameLocator('[data-kit="' + kit + '"] iframe');
        await sample.locator(selector).first().focus();
        await checkFocusRing(
          sample.locator(visible).first(),
          kit + ' ' + family
        );
      }
    }

    // Storage can be unavailable in private or embedded browsers.
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage blocked', 'SecurityError');
        }
      });
    });
    await page.goto('about:blank');
    await page.goto(url + '#window/html/all');
    await ready(page, 'html', 'window');
    await page.locator('#guide').click();
    assert.equal(await page.locator('#strongFocus').isChecked(), false);
    await page.locator('#strongFocus').check();
    await page.keyboard.press('Escape');
    await page.locator('#kit').focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'contrast'
    );
    await checkFocusRing(page.locator('.contrast span'), 'Contrast switch');
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#contrast').isChecked(), true);
    await checkFocusRing(
      page.locator('.contrast span'),
      'Contrast switch after Space'
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function navigation(browser) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 824 },
    reducedMotion: 'reduce'
  });
  watch(page);
  try {
    const before = site.snapshot();
    await page.goto(url);
    await ready(page, 'html', 'window');
    await page.waitForLoadState('networkidle');
    const after = site.snapshot();
    const requests = site.requests.slice(before.requests);
    assert.ok(
      !requests.some(
        ({ url }) =>
          apps.slice(1).some(app => url.startsWith(prefix + app + '/')) ||
          url.endsWith('.txt')
      )
    );
    const body = requests.reduce((sum, req) => sum + req[encoding], 0);
    console.log(
      JSON.stringify({
        encoding,
        body,
        requests: requests.length,
        wire: after.total - before.total
      })
    );
    await page.locator('[data-kit="kitxp"] .source').click();
    await page.locator('#copy:enabled').waitFor();
    await page.locator('#file').selectOption('styles.css');
    assert.match(
      await page.locator('#source code').innerText(),
      /data:image\/svg\+xml/
    );
    await page.keyboard.press('Escape');
    await page.keyboard.press('/');
    const filter = page.locator('#filter');
    assert.ok(await filter.evaluate(el => el.matches(':focus')));
    const announced = text =>
      page
        .locator('#matches[role="status"][aria-live="polite"]')
        .and(page.getByText(text, { exact: true }))
        .waitFor({ state: 'attached' });
    await filter.fill('unknown component');
    await announced('No matches');
    await page.keyboard.press('Escape');
    await announced(catalog.length + ' matches');
    await page.keyboard.type('number input');
    assert.equal(await page.locator('#controls a:visible').count(), 1);
    await announced('1 match');
    await filter.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
    assert.ok(await filter.evaluate(el => el.matches(':focus')));
    await filter.dispatchEvent('keydown', { key: 'Enter', keyCode: 229 });
    assert.ok(await filter.evaluate(el => el.matches(':focus')));
    await page.keyboard.press('Enter');
    await ready(page, 'html', 'number-input');
    await page.locator('[data-kit="kitxp"] .source').click();
    await page.locator('#copy:enabled').waitFor();
    assert.match(
      await page.locator('#source code').innerText(),
      /kitxp\/number-input\/dom/
    );
    await page.locator('#file').selectOption('styles.css');
    assert.match(
      await page.locator('#source code').innerText(),
      /kitxp\/number-input.css/
    );
    assert.doesNotMatch(
      await page.locator('#source code').innerText(),
      /printer.svg/
    );
    await page.keyboard.press('Escape');
    const edited = page
      .frameLocator('[data-kit="kitvista"] iframe')
      .getByRole('spinbutton');
    await edited.fill('6');
    await page.locator('[data-kit="kitvista"] .focus').click();
    await ready(page, 'html', 'number-input', ['kitvista']);
    await page.locator('.contrast').click();
    await page
      .frameLocator('iframe')
      .locator('[data-kitvista-theme=highContrast]')
      .waitFor();
    assert.equal(await edited.inputValue(), '6');
    await page.locator('[data-kit="kitvista"] .focus').click();
    await ready(page, 'html', 'number-input');
    assert.equal(await edited.inputValue(), '6');
    await page.locator('[data-kit="kitvista"] .focus').click();
    await ready(page, 'html', 'number-input', ['kitvista']);
    await page.locator('#adapters a').filter({ hasText: 'Vue' }).click();
    await ready(page, 'vue', 'number-input', ['kitvista']);
    await page.reload();
    await ready(page, 'vue', 'number-input', ['kitvista']);
    await page.goBack();
    await ready(page, 'html', 'number-input', ['kitvista']);
    await page.locator('#guide').click();
    await page.locator('#docs[open]').waitFor();
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
async function checkVersionCompare(page, app) {
  // Follow the tab order into each frame. Locator.press() would move focus
  // to the target even if Tab skipped a control or left the preview.
  await page.locator('#kit').focus();
  const press = key => page.keyboard.press(key);
  for (const kit of kits) {
    const card = page.locator('[data-kit="' + kit + '"]');
    const sample = card.frameLocator('iframe');
    const slider = sample.getByRole('slider', {
      name: 'Reveal local versus shared'
    });
    const status = sample.locator('[aria-live="polite"]');
    const button = name => sample.getByRole('button', { name, exact: true });
    const label = app + ' ' + kit + ' VersionCompare';
    const focused = async target =>
      assert.ok(
        await target.evaluate(node => node.matches(':focus')),
        label + ' expected focus on ' + target.toString()
      );
    async function tabTo(target) {
      await press('Tab');
      await focused(target);
    }
    async function checkValue(value, target) {
      await sample
        .locator(
          `input[aria-valuetext="${value}% local, ${100 - value}% shared"]`
        )
        .waitFor({ state: 'attached' });
      await focused(target);
      assert.equal(await slider.inputValue(), String(value), label);
      assert.equal(
        await status.textContent(),
        target === slider ? '' : value + '% local',
        label
      );
    }
    await tabTo(card.locator('.source'));
    await tabTo(card.locator('.focus'));
    for (const name of ['Local', 'Equal split', 'Shared'])
      await tabTo(button(name));
    await tabTo(slider);
    await checkValue(50, slider);
    await press('ArrowRight');
    await checkValue(51, slider);
    await press('ArrowLeft');
    await checkValue(50, slider);
    for (const { action, steps } of [
      { action: 'Decrease', steps: [45, 40] },
      { action: 'Increase', steps: [45, 50] }
    ]) {
      const step = button(action + ' local reveal by 5%');
      await tabTo(step);
      for (const value of steps) {
        await press('Space');
        await checkValue(value, step);
      }
    }
    const describe = button('Describe changes');
    await tabTo(describe);
    await press('Space');
    await sample.getByText('The ticket changed from teal to navy.').waitFor();
    assert.equal(await describe.getAttribute('aria-expanded'), 'true', label);
    await focused(describe);
  }
}

async function checkRoster(page) {
  // A shrink-to-fit host can hide a person, grow to fit the overflow
  // button and then show the person again on every animation frame.
  const widths = await page.evaluate(async () => {
    const samples = [];
    for (let i = 0; i < 12; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      samples.push(
        [...document.querySelectorAll('iframe')].map(
          frame => frame.contentDocument.querySelector('main').offsetWidth
        )
      );
    }
    return samples.slice(-6);
  });
  for (const sample of widths) assert.deepEqual(sample, widths[0]);
}

async function sources(page, app, slug) {
  // Read the same files a visitor can copy. Check every source against
  // the module used by the build and every relative reference against
  // the other files offered in this dialog.
  for (const kit of kits) {
    await page.locator('[data-kit="' + kit + '"] .source').click();
    await page.locator('#copy:enabled').waitFor();
    const files = await page.evaluate(() => {
      const file = document.getElementById('file');
      const code = document.querySelector('#source code');
      return Object.fromEntries(
        [...file.options].map(option => {
          file.value = option.value;
          file.dispatchEvent(new Event('change'));
          return [file.value, code.textContent];
        })
      );
    });
    const path = app + '/' + kit + '-' + slug;
    const entry = Object.keys(files)[0];
    assert.equal(files[entry], read(path + '.txt'), path);
    assert.ok(files[entry].includes("from '" + kit + '/'), path);
    const markup = files['index.html'];
    const stylesheet = files['styles.css'];
    assert.ok(markup.includes('data-' + kit + '-theme="original"'), path);
    assert.equal(
      markup.includes('<output>'),
      read(path + '.html').includes('<output>'),
      path
    );
    assert.ok(markup.includes('href="./styles.css"'), path);
    const module = app === 'svelte' ? 'main.js' : entry;
    assert.ok(markup.includes('src="./' + module + '"'), path);
    if (app === 'svelte')
      assert.ok(files[module].includes("from './" + entry + "'"), path);
    const expected =
      slug === 'window'
        ? ['window', 'button', 'number-input', 'select']
        : [slug];
    const imports = ['themes/original', ...expected]
      .map(style => "@import '" + kit + '/' + style + ".css';")
      .join('\n');
    assert.equal(stylesheet, imports + '\n\n' + read('preview.css'), path);
    await page.keyboard.press('Escape');
  }
}

async function gallery(browser, name) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 824 },
    reducedMotion: 'reduce'
  });
  watch(page);
  const failures = [];
  try {
    await page.goto(url);
    await ready(page, 'html', 'window');
    for (const app of apps) {
      for (const { slug } of cases) {
        await page.evaluate(
          hash => {
            location.hash = hash;
          },
          slug + '/' + app + '/all'
        );
        await ready(page, app, slug);
        failures.push(...(await page.evaluate(sizes)));
        if (values.sources) await sources(page, app, slug);
        if (slug === 'version-compare') await checkVersionCompare(page, app);
        if (slug === 'presence-group') await checkRoster(page);
        if (slug === 'window') for (const kit of kits) await print(page, kit);
      }
      console.log(name, app, cases.length * kits.length, 'previews');
    }
    await page.setViewportSize({ width: 320, height: 780 });
    await page.locator('#mobile').selectOption('date-picker');
    await ready(page, 'angular', 'date-picker');
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      320
    );
    failures.push(...(await page.evaluate(sizes)));
    assert.deepEqual(failures, []);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function measure(browser, app, kit) {
  let total = 0;
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 }
  });
  try {
    watch(page);
    const expected = kit === 'all' ? kits : [kit];
    for (const slug of ['window', 'date-picker', 'window']) {
      const before = site.snapshot();
      const hash = slug + '/' + app + '/' + kit;
      if (page.url() === 'about:blank') await page.goto(url + '#' + hash);
      else
        await page.evaluate(hash => {
          location.hash = hash;
        }, hash);
      await ready(page, app, slug, expected);
      // Switching examples replaces the frames. Count traffic on the
      // server, including requests that started before the old frame left.
      await page.waitForFunction(() =>
        [...document.querySelectorAll('iframe')].every(
          frame => frame.contentDocument?.readyState === 'complete'
        )
      );
      const deadline = Date.now() + 15000;
      let snapshot;
      do {
        assert.ok(Date.now() < deadline, 'Preview traffic did not stop');
        snapshot = site.snapshot().total;
        await delay(500);
      } while (site.snapshot().total !== snapshot);
      const after = site.snapshot();
      total += after.total - before.total;
      const requests = site.requests.slice(before.requests);
      const body = requests.reduce((sum, req) => sum + req[encoding], 0);
      assert.deepEqual(errors, []);
      for (const { url } of requests) {
        assert.ok(
          !url.endsWith('.txt') &&
            !apps.some(
              other => other !== app && url.startsWith(prefix + other + '/')
            ),
          url
        );
        if (kit !== 'all')
          assert.ok(
            !url.endsWith('.json') &&
              !kits.some(other => other !== kit && url.includes(other + '-')),
            url
          );
      }
      console.log(
        JSON.stringify({
          app,
          kit,
          slug,
          encoding,
          requests: requests.length,
          body,
          wire: after.total - before.total
        })
      );
    }
    return total;
  } finally {
    await page.close();
  }
}
try {
  for (const name of names) {
    const browser = await engines[name].launch(
      name === 'chromium' && process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}
    );
    try {
      if (values.measure) {
        const totals = { all: 0, kit95: 0 };
        for (const app of apps)
          for (const kit of Object.keys(totals))
            totals[kit] += await measure(browser, app, kit);
        if (name === 'chromium') {
          // See docs/explorer-transfer.md for the six cold starts and twelve
          // navigations that count toward each budget.
          assert.ok(totals.all <= 690000, 'Comparison bytes: ' + totals.all);
          assert.ok(totals.kit95 <= 560000, 'Kit95 bytes: ' + totals.kit95);
        }
        continue;
      }
      await settings(browser);
      await navigation(browser);
      await gallery(browser, name);
    } finally {
      await browser.close();
    }
  }
} finally {
  site.close();
}
