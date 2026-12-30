import assert from 'node:assert/strict';
import { mkdtempDisposableSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { kitOptions, unpackKit } from '../internal/contracts/packed.mjs';

const { examples, values } = kitOptions();
assert.ok(values.kit, 'Pass --kit <tarball>');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
using temp = mkdtempDisposableSync(join(tmpdir(), 'kit-styles-'));
const kit = unpackKit(temp.path, values.kit);
const root = join(temp.path, 'node_modules', kit);
const paths = JSON.parse(
  readFileSync(join(root, 'package.json'), 'utf8')
).exports;
const styles = ['themes/original', 'themes/highContrast', 'controls']
  .map(name => readFileSync(join(root, paths['./' + name + '.css']), 'utf8'))
  .join('\n');
const modules = Object.fromEntries(
  Object.entries(paths)
    .filter(([name]) => name.endsWith('/dom'))
    .map(([name, value]) => [name.split('/')[1], value.import])
);
const originals = {
  kit2000: ['0px', 'Tahoma', '12px'],
  kitxp: ['9px', 'Trebuchet MS', '13px'],
  kitvista: ['7px', 'Segoe UI', '13px']
};
assert.ok(Object.hasOwn(originals, kit), 'Expected Kit2000, KitXP or KitVista');

async function mount(modules) {
  const load = family => import(modules[family]);
  const fields = document.createElement('section');
  (await load('button')).mountButton(fields, {
    children: 'Print',
    primary: true
  });
  (await load('text-input')).mountTextInput(fields, {
    ariaLabel: 'Title',
    fullWidth: true
  });
  (await load('number-input')).mountNumberInput(fields, {
    ariaLabel: 'Copies',
    defaultValue: 1,
    width: '100%'
  });
  const options = ['A4', 'A5'].map(label => ({ label, value: label }));
  (await load('select')).mountSelectNative(fields, {
    ariaLabel: 'Paper',
    width: '100%',
    options: [{ label: 'Standard', options }]
  });
  (await load('hourglass')).mountHourglass(fields);
  const pages = document.createElement('div');
  (await load('tabs')).mountTabs(pages, {
    ariaLabel: 'Settings',
    items: [
      { value: 'main', label: 'General', panel: fields },
      { value: 'layout', label: 'Layout', panel: 'Portrait' }
    ]
  });
  (await load('window')).mountWindow(document.querySelector('main'), {
    header: 'Print settings for the office colour printer',
    children: pages,
    style: { width: '100%' }
  });
}

async function glass(page) {
  const frame = page.locator('.kitvista-window');
  const blurred = () =>
    frame.evaluate(node =>
      getComputedStyle(node).backdropFilter.includes('blur(')
    );
  assert.equal(await blurred(), false);
  await page.addStyleTag({
    content: readFileSync(join(root, paths['./glass.css']), 'utf8')
  });
  assert.equal(await blurred(), false);
  const supported = await page.evaluate(() => {
    const desktop = document.querySelector('main');
    desktop.dataset.kitvistaGlass = 'true';
    return (
      desktop.dataset.kitvistaTheme === 'original' &&
      matchMedia(
        '(forced-colors: none) and (prefers-reduced-transparency: no-preference)'
      ).matches &&
      CSS.supports('backdrop-filter', 'blur(1px)')
    );
  });
  assert.equal(await blurred(), supported);
  if (supported) {
    const color = await page
      .locator('.kitvista-window-content')
      .evaluate(node => getComputedStyle(node).backgroundColor);
    assert.match(color, /^rgb\(/);
  }
  await page
    .locator('main')
    .evaluate(el => el.removeAttribute('data-kitvista-glass'));
  assert.equal(await blurred(), false);
}

async function check(browser, mode) {
  const touch = mode === 'touch';
  const theme = mode === 'contrast' ? 'highContrast' : 'original';
  const page = await browser.newPage({
    viewport: { width: mode === 'zoom' ? 640 : 320, height: 900 },
    hasTouch: touch,
    reducedMotion: 'no-preference',
    forcedColors: mode === 'forced' ? 'active' : 'none'
  });
  page.setDefaultTimeout(3000);
  try {
    await page.route('**/*', route => {
      const { pathname, origin } = new URL(route.request().url());
      if (origin !== 'http://styles.test') return route.abort();
      if (pathname === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html dir="${mode === 'contrast' ? 'rtl' : 'ltr'}"><meta name="viewport" content="width=device-width">
        <style>${styles}</style><main data-${kit}-theme="${theme}"></main>`
        });
      if (!pathname.startsWith('/dist/') || !pathname.endsWith('.js'))
        return route.abort();
      return route.fulfill({
        path: join(root, pathname),
        contentType: 'text/javascript'
      });
    });
    await page.goto('http://styles.test');
    await page.evaluate(mount, modules);
    if (kit === 'kitvista') await glass(page);
    const caption = page.locator('.' + kit + '-window-header');
    if (mode === 'zoom') {
      const signature = await caption.evaluate(el => {
        const s = getComputedStyle(el);
        return [
          getComputedStyle(el.parentElement).borderTopLeftRadius,
          s.fontFamily.split(',')[0].replaceAll('"', ''),
          s.fontSize
        ];
      });
      assert.deepEqual(signature, originals[kit]);
      await page.evaluate(
        () => (document.documentElement.style.fontSize = '200%')
      );
      assert.equal(
        await caption.evaluate(el => getComputedStyle(el).fontSize),
        parseFloat(originals[kit][2]) * 2 + 'px'
      );
      await page.evaluate(() => (document.documentElement.style.fontSize = ''));
      const { height } = await caption.boundingBox();
      await page.evaluate(() => (document.body.style.zoom = '200%'));
      assert.ok((await caption.boundingBox()).height >= height * 2 - 1);
    }
    if (mode === 'contrast') {
      const button = page.getByRole('button', { name: 'Print' });
      assert.deepEqual(
        await button.evaluate(el => {
          const s = getComputedStyle(el);
          return [s.color, s.backgroundColor, s.backgroundImage];
        }),
        ['rgb(255, 255, 255)', 'rgb(0, 0, 0)', 'none']
      );
    }
    const indicator = page.locator('.' + kit + '-hourglass > span');
    const animation = () =>
      indicator.evaluate(el => getComputedStyle(el).animationName);
    assert.notEqual(await animation(), 'none');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await animation(), 'none');
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )
    );
    if (touch) {
      assert.ok(
        await page.evaluate(() => matchMedia('(pointer:coarse)').matches)
      );
      const targets = page.locator(
        'button:not([aria-hidden=true]), input, select'
      );
      for (const field of await targets.all()) {
        const { width, height } = await field.boundingBox();
        assert.ok(
          Math.min(width, height) >= 44,
          `${await field.getAttribute('class')} ${width} × ${height}`
        );
      }
      await page.locator('[data-number-input-action=increment]').tap();
      assert.equal(await page.getByRole('spinbutton').inputValue(), '2');
      return;
    }
    async function move(selector, key = 'Tab') {
      await page.keyboard.press(key);
      const target = page.locator(selector + ':focus');
      await target.waitFor();
      assert.ok(
        await target.evaluate(el =>
          [el, el.parentElement, el.parentElement.parentElement].some(node => {
            const s = getComputedStyle(node);
            return (
              parseFloat(s.outlineWidth) >= 1 &&
              s.outlineStyle !== 'none' &&
              s.outlineColor !== 'rgba(0, 0, 0, 0)'
            );
          })
        ),
        selector + ' needs a focus outline'
      );
    }
    const selected = '[role=tab][aria-selected=true]';
    await move(selected);
    if (mode === 'forced') {
      const border = await page
        .locator(selected)
        .evaluate(el => getComputedStyle(el).borderTopWidth);
      assert.equal(border, '3px');
    }
    await move(selected, mode === 'contrast' ? 'ArrowLeft' : 'ArrowRight');
    assert.equal(await page.locator('[role=tab]:focus').innerText(), 'Layout');
    await move(selected, 'Home');
    await move('[role=tabpanel]');
    await move('button:not([role=tab])');
    await move('input[type=text]');
    await move('input[type=number]');
    await page.keyboard.press('ArrowUp');
    await move('[data-number-input-action=increment]');
    await move('[data-number-input-action=decrement]');
    await move('select');
    assert.equal(await page.getByRole('spinbutton').inputValue(), '2');
  } finally {
    await page.close();
  }
}

for (const name of values['all-browsers']
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium']) {
  const browser = await engines[name].launch(
    name === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    for (const mode of ['zoom', 'touch', 'contrast', 'forced']) {
      await check(browser, mode);
      process.stdout.write(`${kit} ${name} ${mode} passed\n`);
    }
  } finally {
    await browser.close();
  }
}
