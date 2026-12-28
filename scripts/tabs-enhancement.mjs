import assert from 'node:assert/strict';
import { mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'vite';

export async function tabFixture(examples, server) {
  const html = await server(
    'html',
    `
    import { renderTabLinks } from 'kit95/tabs/server';
    const links = renderTabLinks({
      ariaLabel: 'Print settings',
      items: [
        { panelId: 'tray', label: ['Tray ', 1] },
        { panelId: '紙-100%', label: 'Paper' }
      ]
    });
    export const html = '<!doctype html><meta charset="utf-8"><title>Print</title>' +
      '<form action="/print" id="settings">' + links +
      '<section class="kit95-tab-body" id="tray" aria-labelledby="tray-tab">' +
        '<label>Copies<input name="copies" value="2" required></label></section>' +
      '<section class="kit95-tab-body" id="紙-100%" aria-labelledby="紙-100%-tab">' +
        '<label>Size<input name="size" id="size" required></label></section>' +
      '<button type="submit">Print</button></form>';
  `
  );
  using temp = mkdtempDisposableSync(join(examples, 'html', 'tabs-'));
  const entry = join(temp.path, 'enhance.js');
  writeFileSync(entry, "export { enhanceTabs } from 'kit95/tabs/enhance';");
  const [{ output }] = await build({
    root: temp.path,
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      target: 'es2026',
      lib: { entry, name: 'KitTabs', formats: ['iife'] }
    }
  });
  return { html, script: output.find(chunk => chunk.isEntry).code };
}

export async function checkTabLinks(browser, fixture) {
  const url = 'http://example.test/';
  const hash = '#' + encodeURIComponent('紙-100%');
  for (const enhance of [false, true]) {
    const page = await browser.newPage({ javaScriptEnabled: enhance });
    try {
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route(url + '**', route =>
        route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: fixture.html
        })
      );
      await page.goto(url + (enhance ? '#tray' : hash));
      const copies = page.getByLabel('Copies');
      const size = page.getByLabel('Size');
      const print = page.getByRole('button', { name: 'Print' });
      const tray = page.getByRole('tab', { name: 'Tray 1', selected: true });
      const paper = page.getByRole('tab', { name: 'Paper', selected: true });
      const native = async () => {
        assert.equal(await page.getByRole('region').count(), 2);
        assert.equal(await page.getByRole('link').count(), 2);
        assert.equal(await page.getByRole('tab').count(), 0);
      };
      await native();
      await copies.fill('7');
      await size.fill('A4');
      if (enhance) {
        await page.addScriptTag({ content: fixture.script });
        const start = initialPanelId =>
          page.evaluate(id => {
            window.tabControl = window.KitTabs.enhanceTabs(
              document.getElementById('settings'),
              { initialPanelId: id }
            );
          }, initialPanelId);
        await start('tray');
        await paper.waitFor();
        assert.equal(await size.inputValue(), 'A4');
        await size.and(page.locator(':focus')).waitFor();
        await paper.click();
        await page.waitForURL(url + hash);
        await paper.press('Home');
        await tray.and(page.locator(':focus')).waitFor();
        await page.waitForURL(url + '#tray');
        await page.goBack();
        await paper.waitFor();
        await page.goForward();
        await tray.waitFor();
        await page.evaluate(() => {
          history.pushState({ route: 'layout' }, '', '#size');
          window.tabControl.sync();
        });
        await paper.waitFor();
        await page.goBack();
        await tray.waitFor();
        await page.goForward();
        await paper.waitFor();
        assert.deepEqual(await page.evaluate(() => history.state), {
          route: 'layout'
        });
        assert.equal(await size.inputValue(), 'A4');
        await size.fill('');
        await paper.press('Home');
        await tray.waitFor();
        await print.click();
        await paper.waitFor();
        await size.and(page.locator(':focus')).waitFor();
        await size.fill('Letter');
        await page.evaluate(() => window.tabControl.destroy());
        await native();
        assert.equal(await copies.inputValue(), '7');
        assert.equal(await size.inputValue(), 'Letter');
        await page.getByRole('link', { name: 'Tray 1' }).click();
        await page.waitForURL(url + '#tray');
        await print.focus();
        const length = await page.evaluate(() => history.length);
        await start('紙-100%');
        await paper.waitFor();
        assert.equal(page.url(), url + '#tray');
        assert.equal(await page.evaluate(() => history.length), length);
        await print.and(page.locator(':focus')).waitFor();
        await page.evaluate(() => window.tabControl.destroy());
        await start('missing');
        await tray.waitFor();
        assert.equal(await size.isVisible(), false);
      } else {
        await page.getByRole('link', { name: 'Tray 1' }).click();
        await page.waitForURL(url + '#tray');
        await native();
      }
      await print.click();
      await page.waitForURL(
        url + 'print?copies=7&size=' + (enhance ? 'Letter' : 'A4')
      );
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}
