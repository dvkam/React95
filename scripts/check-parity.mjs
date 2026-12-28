import assert from 'node:assert/strict';
import { copyFileSync, mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

import { build } from 'vite';

import { checkActions } from './gallery-actions.mjs';
import { STANDALONE_CONTROLS } from './standalone-controls.ts';

assert.ok(
  process.argv[2],
  'Pass the directory created by verify:package --examples.'
);
const examples = resolve(process.argv[2], 'examples');
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const families = STANDALONE_CONTROLS.map(({ slug, smokeCheck }) => ({
  props: smokeCheck.props,
  children: smokeCheck.children,
  slug,
  component: slug === 'tabs' ? 'Tabs' : smokeCheck.component
}));

function client(app, root) {
  const prefix = {
    html: 'mount',
    solid: 'create',
    svelte: 'attach',
    angular: 'connect'
  };
  const imports = families
    .map(({ slug, component }) => {
      const special = component === 'NumberInput' || component === 'Tabs';
      const name =
        (prefix[app] ?? '') +
        component +
        (app === 'solid' && special ? 'Ref' : '');
      const path =
        (app === 'html' ? 'dom' : app) +
        (app === 'svelte' && special ? '/attachment' : '');
      return `import {${name} as use${component}} from 'kit95/${slug}/${path}';`;
    })
    .join('\n');
  const common = `
    ${imports}
    import 'kit95/themes/original.css';
    import 'kit95/themes/highContrast.css';
    import 'kit95/controls.css';
    const host = document.querySelector('main');
    const families = ${JSON.stringify(families)};
    const views = [${families.map(f => 'use' + f.component).join(',')}];
    import {options, sample, sortFiles, tabs} from './parity-samples.mjs';
    function append(family) {
      const slot = host.appendChild(document.createElement('section'));
      slot.dataset.family = family.slug;
      return slot;
    }
  `;
  let mount;
  switch (app) {
    case 'react':
      mount = `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {MenuListItem} from 'kit95/menu-list/react';
      import {nextTableSort} from 'kit95/table/core';
      import {TableHead,TableBody,TableRow,TableHeadCell,TableDataCell} from 'kit95/table/react';
      import {Tab,TabBody} from 'kit95/tabs/react';
      function Settings() {
        const [value,onChange] = useState('tray');
        const items = tabs(h('input',{key:'copies',size:4,'aria-label':'Copies per sheet'}));
        return [
          h(useTabs,{key:'tabs',value,onChange,'aria-label':'Settings'},items.map(t=>
            h(Tab,{key:t.value,value:t.value,id:t.value,'aria-controls':t.value+'-panel',
              as:t.href?'a':'button',href:t.href,onClick:t.onClick},t.label))),
          ...items.map(t=>h(TabBody,{
            key:t.value,id:t.value+'-panel','aria-labelledby':t.value,
            role:'tabpanel',tabIndex:t.panelTabIndex,hidden:t.value!==value
          },t.panel))
        ];
      }
      function render(family,i) {
        const {component,props,children} = family;
        const view = views[i];
        switch(component) {
          case 'MenuList': return h(view,props,h(MenuListItem,null,'Open'),h(MenuListItem,null,'Save'));
          case 'Table': return h(view,null,
            h('caption',{className:'kit95-table-caption'},'Documents'),
            h('colgroup',{className:'kit95-table-column-group',span:1}),
            h('colgroup',{className:'kit95-table-column-group',span:2}),
            h(TableHead,null,
              h(TableRow,null,
                h(TableHeadCell,{
                  scope:'col',rowSpan:2,sort:'asc',
                  onSort:()=>sortFiles(nextTableSort('name',{column:'name',direction:'asc'}))
                },'Name'),
                h(TableHeadCell,{scope:'colgroup',colSpan:2},'Pages')),
              h(TableRow,null,
                h(TableHeadCell,{scope:'col'},'Sent'),
                h(TableHeadCell,{scope:'col'},'Total'))),
            h(TableBody,null,h(TableRow,null,
              h(TableDataCell,null,'Letter.txt'),h(TableDataCell,null,1),h(TableDataCell,null,2))),
            h(TableBody,null,h(TableRow,null,
              h(TableDataCell,null,'Notes.txt'),h(TableDataCell,null,1),h(TableDataCell,null,1))),
            h('tfoot',{className:'kit95-table-foot'},h(TableRow,null,
              h(TableHeadCell,{scope:'row'},'All'),h(TableDataCell,null,2),h(TableDataCell,null,3))));
          case 'Tabs': return h(Settings);
          case 'Tooltip': return h(view,props,children);
          default: return h(view,options(family));
        }
      }
      createRoot(host).render(families.map((f,i)=>h('section',{'data-family':f.slug,key:f.slug},render(f,i))));
    `;
      break;
    case 'vue':
      mount = `
      import {createApp,h,ref} from 'vue';
      import {Tab,TabBody} from 'kit95/tabs/vue';
      const Settings = {setup() {
        const selected = ref('tray');
        return () => {
          const items = tabs(h('input',{size:4,'aria-label':'Copies per sheet'}));
          return [
            h(useTabs,{modelValue:selected.value,'onUpdate:modelValue':v=>selected.value=v,'aria-label':'Settings'},()=>
              items.map(t=>h(Tab,{value:t.value,id:t.value,panelId:t.value+'-panel',
                as:t.href?'a':'button',href:t.href,onClick:e=>t.onClick?.(t.value,e)},()=>t.label))),
            ...items.map(t=>h(TabBody,{
              tabId:t.value,id:t.value+'-panel',tabindex:t.panelTabIndex,selected:t.value===selected.value
            },()=>t.panel))
          ];
        };
      }};
      function render(family,i) {
        const view=views[i];
        if(family.component==='NumberInput')return h(view,family.props);
        if(family.component==='Tabs')return h(Settings);
        return h(view,{options:sample(families[i])});
      }
      createApp({render:()=>families.map((f,i)=>h('section',{'data-family':f.slug},render(f,i)))}).mount(host);
    `;
      break;
    case 'html':
      mount =
        'views.forEach((mount,i)=>mount(append(families[i]),sample(families[i])));';
      break;
    case 'solid':
      mount = `
      import {createRoot} from 'solid-js';
      createRoot(()=>views.forEach((create,i)=>create(()=>sample(families[i]))(append(families[i]))));
    `;
      break;
    case 'angular':
      mount = `
      import '@angular/compiler';
      import {Component,ElementRef,signal} from '@angular/core';
      import {bootstrapApplication} from '@angular/platform-browser';
      class Fixture {
        constructor() {
          views.forEach((connect,i)=>connect(signal(new ElementRef(append(families[i]))),()=>sample(families[i])));
        }
      }
      Component({selector:'main',template:'',standalone:true})(Fixture);
      await bootstrapApplication(Fixture);
    `;
      break;
    case 'svelte':
      writeFileSync(
        join(root, 'Gallery.svelte'),
        `<script>${common}</script>
        ${families.map(({ slug, component }, i) => `<section data-family="${slug}" {@attach use${component}(()=>sample(families[${i}]))}></section>`).join('\n')}`
      );
      return `import {mount} from 'svelte'; import Gallery from './Gallery.svelte'; mount(Gallery,{target:document.querySelector('main')});`;
  }
  return common + mount;
}

async function compile(app, root) {
  const directory = join(examples, app);
  copyFileSync(
    new URL('./parity-samples.mjs', import.meta.url),
    join(root, 'parity-samples.mjs')
  );
  writeFileSync(
    join(root, 'index.html'),
    `<!doctype html><html lang="en"><meta charset="utf-8"><title>Kit95 gallery</title><link rel="icon" href="data:,">
  <style>body{margin:0}main{background:var(--kit95-material);color:var(--kit95-material-text)}section[data-family]{display:flow-root;position:relative;padding:8px}</style>
  <header><h1>Kit95 gallery</h1></header><main data-kit95-theme="original"></main><script type="module" src="./client.js"></script>`
  );
  writeFileSync(join(root, 'client.js'), client(app, root));
  await build({
    root,
    configFile: app === 'svelte' ? join(directory, 'vite.config.ts') : false,
    logLevel: 'error',
    build: { target: 'es2026' }
  });
}

async function compare(browser, app, root, reference) {
  // A static hourglass lets us compare screenshots without timing the animated GIF.
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 480, height: 800 }
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('**/*', route => {
    const { pathname, origin } = new URL(route.request().url());
    if (origin !== 'http://example.test') return route.abort();
    return route.fulfill({
      path: join(root, 'dist', pathname === '/' ? 'index.html' : pathname)
    });
  });
  const result = {};
  try {
    async function openGallery() {
      await page.goto('http://example.test/');
      await page.waitForFunction(
        count =>
          [...document.querySelectorAll('[data-family]')].filter(s =>
            s.querySelector('[class*=kit95-]')
          ).length === count,
        families.length,
        { timeout: 10000 }
      );
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(img => img.decode()));
      });
    }
    for (const theme of ['original', 'highContrast']) {
      if (theme === 'original' || process.argv.includes('--actions'))
        await openGallery();
      if (theme === 'highContrast') {
        await page.setViewportSize({ width: 320, height: 800 });
        await page.evaluate(() => {
          document.documentElement.dir = 'rtl';
          document.querySelector('main').dataset.kit95Theme = 'highContrast';
        });
      }
      const label = [browser.browserType().name(), app, theme].join(' ');
      const tree = await page.locator('main').ariaSnapshot();
      // WebKit can paint a different phase of the 1px hatch pattern on
      // consecutive loads of identical HTML. Compare its layout and CSS.
      const png =
        browser.browserType().name() === 'webkit'
          ? undefined
          : await page.screenshot({
              fullPage: true,
              animations: 'disabled'
            });
      const boxes = await page.locator('[data-family]').evaluateAll(nodes =>
        Object.fromEntries(
          nodes.map(el => [
            el.dataset.family,
            [...el.querySelectorAll('[class*="kit95-"]')]
              .filter(item => item.getClientRects().length)
              .map(item => {
                const { x, y, width, height } = item.getBoundingClientRect();
                const style = getComputedStyle(item);
                return [
                  x,
                  y,
                  width,
                  height,
                  style.color,
                  style.backgroundColor,
                  style.backgroundImage,
                  style.border,
                  style.font,
                  style.boxShadow
                ];
              })
          ])
        )
      );
      const overflow = await page
        .locator('section[data-family]')
        .evaluateAll(sections =>
          sections
            .filter(section => section.scrollWidth > section.clientWidth)
            .map(section => [
              section.dataset.family,
              section.scrollWidth,
              section.clientWidth
            ])
        );
      assert.deepEqual(overflow, [], label + ' horizontal overflow');
      const meter = await page
        .locator('.kit95-progress-bar__value')
        .evaluate(track => {
          const fill = getComputedStyle(track, '::after');
          return {
            width: parseFloat(fill.width),
            track: track.getBoundingClientRect().width,
            clip: fill.clipPath,
            color: getComputedStyle(track).backgroundColor,
            label: fill.color
          };
        });
      assert.equal(meter.color, meter.label, label + ' tile track');
      // The grid stays full width while the visible part grows.
      assert.ok(Math.abs(meter.width - meter.track) < 1, label + ' tile width');
      assert.match(meter.clip, /^inset\([^)]*55%/, label + ' tile clip at 45%');
      const margins = await page
        .locator('.kit95-date-picker')
        .evaluate(root => {
          const style = getComputedStyle(root);
          return [
            style.marginBlockStart,
            style.marginInlineStart,
            style.marginInlineEnd
          ];
        });
      const side = theme === 'original' ? '20px' : '13px';
      assert.deepEqual(
        margins,
        ['20px', side, side],
        label + ' calendar margins'
      );
      if (reference) {
        for (const { slug } of families) {
          assert.deepEqual(
            boxes[slug],
            reference[theme].boxes[slug],
            label + ' ' + slug + ' layout or style'
          );
        }
        assert.equal(
          tree,
          reference[theme].tree,
          label + ' accessibility tree'
        );
        if (png)
          assert.ok(
            png.equals(reference[theme].png),
            label + ' screenshot differs from plain HTML'
          );
      }
      result[theme] = { tree, png, boxes };
      if (process.argv.includes('--actions')) {
        await checkActions(page, theme === 'highContrast');
        console.log(label, 'keyboard and form checks passed');
      }
    }
    assert.deepEqual(errors, []);
    return result;
  } catch (e) {
    console.error(app, errors);
    throw e;
  } finally {
    await page.close();
  }
}

// Build each adapter once, then compare it to HTML in the same engine.
const names = process.argv.includes('--all-browsers')
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
const apps = ['html', 'react', 'vue', 'solid', 'svelte', 'angular'];
using scratch = new DisposableStack();
const roots = new Map();
for (const app of apps) {
  const root = scratch.use(
    mkdtempDisposableSync(join(examples, app, 'gallery-'))
  ).path;
  await compile(app, root);
  roots.set(app, root);
}
for (const name of names) {
  const browser = await engines[name].launch(
    name === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    let reference;
    for (const [app, root] of roots) {
      const current = await compare(browser, app, root, reference);
      reference ??= current;
      console.log(name, app, families.length, 'families in two themes');
    }
  } finally {
    await browser.close();
  }
}
