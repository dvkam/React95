import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

import { endpoint } from '../examples/directory/people.mjs';
import { serve } from '../examples/html/benchmark/http.mjs';
import { buildDirectory } from './build-directory.mjs';

const examples = resolve(process.argv[2], 'examples');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const files = await buildDirectory(examples, 'html', 'progressive');
const server = await serve(files, 'gzip', endpoint);

async function review(page) {
  await page.getByRole('button', { name: 'Review selection' }).click();
  await page.getByRole('heading', { name: 'Review selection' }).waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  );
  const params = new URL(page.url()).searchParams;
  assert.deepEqual(params.getAll('id'), ['5', '1']);
  assert.equal(params.has('q'), false);
  assert.deepEqual(await page.getByRole('listitem').allTextContents(), [
    'Ada Perez, Design, ada.perez@example.org',
    'Sam Lee, Design, sam.lee@example.org'
  ]);
  assert.equal(await page.locator('script').count(), 0);
  await page.getByRole('button', { name: 'Edit selection' }).click();
  await page.getByRole('button', { name: /Remove Sam Lee, Design/ }).waitFor();
  await page.getByRole('button', { name: /Remove Ada Perez/ }).waitFor();
}

async function checkForm(browser) {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 640 }
  });
  page.setDefaultTimeout(5000);
  try {
    await page.goto(server.url);
    const input = page.getByLabel('Find a person');
    const button = name => page.getByRole('button', { name });
    const checkLayout = async () => {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        )
      );
    };
    await input.fill('Sam Lee');
    await input.press('Enter');
    await button(/Add Sam Lee, Legal/).waitFor();
    await checkLayout();
    await button(/Add Sam Lee, Legal/).click();
    await button(/Remove Sam Lee, Legal/).waitFor();
    await input.fill('Ada Perez');
    await button('Search').click();
    await button(/Add Ada Perez/).click();
    await button(/Remove Sam Lee, Legal/).click();
    await button(/Remove Ada Perez/).waitFor();
    await input.fill('s');
    await input.press('Enter');
    await page.getByText(/Enter more of the name/).waitFor();
    await input.fill('Sofia');
    await input.press('Enter');
    await button(/Add Sofia Webb/).waitFor();
    await input.fill('Sam Lee');
    await input.press('Enter');
    await button(/Add Sam Lee, Design/).click();
    await button(/Remove Sam Lee, Design/).waitFor();
    await button(/Remove Ada Perez/).waitFor();
    assert.equal(await button(/Remove Sam Lee, Legal/).count(), 0);
    await checkLayout();
    await input.fill('draft search');
    await review(page);
    await checkLayout();
    const text = '<notes> & "héllo"';
    await input.fill(text);
    await input.press('Enter');
    await page.getByText('No other matches.').waitFor();
    assert.equal(await input.inputValue(), text);
    assert.equal(await page.locator('notes,script').count(), 0);

    await page.goto(server.url + '?review=1&id=5&id=5&id=unknown&add=1');
    assert.deepEqual(await page.getByRole('listitem').allTextContents(), [
      'Ada Perez, Design, ada.perez@example.org'
    ]);
    await page.goto(server.url + '?review=1');
    await page.getByText('No reviewers selected.').waitFor();
    await button('Edit selection').click();
    await input.waitFor();
  } finally {
    await page.close();
  }
}

async function checkUpgrade(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  try {
    await page.goto(server.url);
    const input = page.getByRole('combobox', { name: 'Find a person' });
    await input.fill('Ada Perez');
    await page.getByRole('option', { name: /Design/ }).waitFor();
    await input.press('ArrowDown');
    await input.press('Enter');
    await page.getByRole('button', { name: 'Remove Ada Perez' }).waitFor();
    await input.fill('Sam Lee');
    await page.getByRole('option', { name: /Design/ }).click();
    await input.fill('draft search');
    await input.press('Escape');
    await review(page);
    await page.goto(server.url);

    // Model someone who began typing before the module could run.
    await page.addInitScript(() =>
      document.addEventListener('readystatechange', () => {
        if (document.readyState === 'interactive') {
          const field = document.querySelector('input[name=q]');
          field?.focus();
          if (field) field.value = 'Sam';
        }
      })
    );
    await page.reload();
    const draft = page.getByLabel('Find a person');
    assert.equal(await draft.inputValue(), 'Sam');
    assert.ok(await draft.evaluate(node => node.matches(':focus')));
    await draft.press('Enter');
    await page.getByRole('button', { name: /Add Sam Lee, Design/ }).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

try {
  for (const name of ['chromium', 'firefox', 'webkit']) {
    const browser = await engines[name].launch(
      name === 'chromium' && process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}
    );
    try {
      await checkForm(browser);
      await checkUpgrade(browser);
      console.log(
        name,
        'passed native and enhanced review, keyboard selection and early edits'
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
