import assert from 'node:assert/strict';
import { mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'vite';

export async function dateFixture(examples, server) {
  const html = await server(
    'html',
    `
   import {renderDatePicker} from 'kit95/fields/server';
   export const html='<!doctype html><title>Date</title><form action="/print">'+
     renderDatePicker({label:'Print date', name:'date',defaultValue:'2024-01-31',required:true,max:'2024-03-01'})+
     '<button type="submit">Print</button><button type="reset">Reset</button></form>';
 `
  );
  using root = mkdtempDisposableSync(join(examples, 'html', 'date-'));
  const entry = join(root.path, 'client.js');
  writeFileSync(
    entry,
    `
   import {enhanceDatePicker} from 'kit95/date-picker/dom';
   import 'kit95/date-picker.css';
   const field=document.querySelector('.kit95-date-field');
   const edits=[];
   for (const type of ['input','change'])field.addEventListener(type,event=>{
     if(event.target.type==='date')edits.push([type,event.target.value])
   });
   window.edits=edits;
   window.binding=enhanceDatePicker(field);
 `
  );
  const [{ output }] = await build({
    root: root.path,
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      target: 'es2026',
      lib: { entry, name: 'KitDate', formats: ['iife'] }
    }
  });
  return {
    html,
    script: output.find(chunk => chunk.isEntry).code,
    css: output.find(
      chunk => chunk.type === 'asset' && chunk.fileName.endsWith('.css')
    ).source
  };
}

export async function checkDate(browser, fixture) {
  for (const enhance of [false, true]) {
    const page = await browser.newPage({
      javaScriptEnabled: enhance,
      viewport: { width: 320, height: 680 }
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.route('http://date.test/**', route =>
        route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: '<style>' + fixture.css + '</style>' + fixture.html
        })
      );
      await page.goto('http://date.test/');
      const date = page
        .getByLabel('Print date', { exact: true })
        .and(page.locator('input'));
      const button = name => page.getByRole('button', { name, exact: true });
      const trigger = button('Calendar…');
      assert.equal(await trigger.count(), 0);
      await date.fill('2024-02-29');
      if (enhance) {
        const original = await date.elementHandle();
        await page.addScriptTag({ content: fixture.script });
        assert.ok(
          await date.evaluate((node, initial) => node === initial, original)
        );
        await trigger.press('Enter');
        const dialog = page.getByRole('dialog', { name: 'Print date' });
        const day = dialog.getByRole('button', { name: /February 29, 2024/ });
        assert.ok(await day.evaluate(node => node.matches(':focus')));
        await dialog.getByRole('spinbutton', { name: 'Year' }).press('Enter');
        assert.equal(page.url(), 'http://date.test/');
        await day.press('PageDown');
        await button('OK').press('Enter');
        await dialog.getByRole('alert').filter({ hasText: /./ }).waitFor();
        assert.equal(await date.inputValue(), '2024-02-29');
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        assert.ok(await trigger.evaluate(node => node.matches(':focus')));
        await trigger.press('Enter');
        await day.press('ArrowRight');
        await button('OK').press('Enter');
        await dialog.waitFor({ state: 'hidden' });
        assert.equal(await date.inputValue(), '2024-03-01');
        assert.deepEqual(await page.evaluate(() => window.edits), [
          ['input', '2024-03-01'],
          ['change', '2024-03-01']
        ]);
        await trigger.press('Enter');
        await button('Cancel').press('Enter');
        assert.equal(await date.inputValue(), '2024-03-01');
        await button('Reset').press('Enter');
        assert.equal(await date.inputValue(), '2024-01-31');
        await date.fill('2024-02-29');
        const before = await page.evaluate(() => window.edits);
        await trigger.press('Enter');
        await button('OK').press('Enter');
        assert.deepEqual(await page.evaluate(() => window.edits), before);
        await trigger.press('Enter');
        await date.evaluate(node => node.toggleAttribute('readonly', true));
        await dialog.waitFor({ state: 'hidden' });
        assert.ok(await trigger.isDisabled());
        await date.evaluate(node => node.toggleAttribute('readonly', false));
        assert.ok(await trigger.isEnabled());
        await page.evaluate(() => window.binding.destroy());
        assert.equal(await trigger.count(), 0);
      }
      await button('Print').press('Enter');
      await page.waitForURL('http://date.test/print?date=2024-02-29');
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}
