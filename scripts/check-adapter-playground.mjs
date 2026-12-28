import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';
import { catalog } from './catalog-examples.mjs';

assert.ok(
  process.argv[2],
  'Pass the directory used to build the adapter playground.'
);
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

async function check(browser) {
  const server = await serve(files, 'gzip');
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 }
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const previewRequests = () =>
    server.requests.filter(r => r.url.startsWith('/adapters/'));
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
      assert.ok(assets.every(r => r.url.startsWith('/adapters/' + slug + '/')));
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
    assert.equal(
      server.requests.filter(r => r.url.startsWith('/catalog/')).length,
      0
    );
    const example = page.getByRole('combobox', { name: 'Component example' });
    assert.equal(await example.locator('option').count(), catalog.length + 1);
    if (process.argv.includes('--catalog'))
      await page.setViewportSize({ width: 1366, height: 900 });
    const subset = process.argv.includes('--catalog')
      ? catalog
      : catalog.filter(({ slug }) =>
          ['button', 'tabs', 'token-field'].includes(slug)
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
    await frame.getByRole('tab', { name: 'General' }).waitFor();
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
