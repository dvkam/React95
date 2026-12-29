import assert from 'node:assert/strict';
import { copyFileSync, mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { build } from 'vite';

import {
  checkChunk,
  kitNames,
  kitOptions,
  unpackKit
} from '../internal/contracts/packed.mjs';
import { checkActions } from './gallery-actions.mjs';
import { STANDALONE_CONTROLS } from './standalone-controls.ts';

const { examples, values } = kitOptions({ actions: { type: 'boolean' } });
const engines = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const families = STANDALONE_CONTROLS.map(({ slug, smokeCheck }) => ({
  props: smokeCheck.props,
  children: smokeCheck.children,
  slug,
  component: slug === 'tabs' ? 'Tabs' : smokeCheck.component
}));

function client(app, root, kit) {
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
      return `import {${name} as use${component}} from '${kit}/${slug}/${path}';`;
    })
    .join('\n');
  const common = `
    ${imports}
    import '${kit}/themes/original.css';
    import '${kit}/themes/highContrast.css';
    import '${kit}/controls.css';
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
      import {MenuListItem} from '${kit}/menu-list/react';
      import {nextTableSort} from '${kit}/table/core';
      import {TableHead,TableBody,TableRow,TableHeadCell,TableDataCell} from '${kit}/table/react';
      import {Tab,TabBody} from '${kit}/tabs/react';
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
            h('caption',{className:'${kit}-table-caption'},'Documents'),
            h('colgroup',{className:'${kit}-table-column-group',span:1}),
            h('colgroup',{className:'${kit}-table-column-group',span:2}),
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
            h('tfoot',{className:'${kit}-table-foot'},h(TableRow,null,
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
      import {Tab,TabBody} from '${kit}/tabs/vue';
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

async function compile(app, root, kit) {
  const directory = join(examples, app);
  const title = kitNames[kit];
  copyFileSync(
    new URL('./parity-samples.mjs', import.meta.url),
    join(root, 'parity-samples.mjs')
  );
  writeFileSync(
    join(root, 'index.html'),
    `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title} gallery</title><link rel="icon" href="data:,">
  <style>body{margin:0}main{background:var(--${kit}-material);color:var(--${kit}-material-text)}section[data-family]{display:flow-root;position:relative;padding:8px}</style>
  <header><h1>${title} gallery</h1></header><main data-${kit}-theme="original"></main><script type="module" src="./client.js"></script>`
  );
  writeFileSync(join(root, 'client.js'), client(app, root, kit));
  const { output } = await build({
    root,
    configFile: app === 'svelte' ? join(directory, 'vite.config.ts') : false,
    logLevel: 'error',
    build: { target: 'es2026' }
  });
  for (const item of output) {
    if (item.type === 'chunk') checkChunk(item, kit, app);
    if (kit !== 'kit95' && item.fileName.endsWith('.css'))
      assert.doesNotMatch(Buffer.from(item.source).toString('utf8'), /kit95-/);
  }
}

async function compare(browser, app, root, reference, kit) {
  // A static hourglass lets us compare screenshots without timing the animated GIF.
  // Keep the new caption gradients in one Chromium viewport. Stitching a
  // longer page can change their dithering between identical renders.
  const height =
    kit !== 'kit95' && browser.browserType().name() === 'chromium' ? 4600 : 800;
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 480, height }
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
  const classes = '[class*="' + kit + '-"]';
  const result = {};
  try {
    async function openGallery() {
      await page.goto('http://example.test/');
      await page.waitForFunction(
        ([selector, count]) =>
          document.querySelectorAll(selector).length === count,
        ['[data-family]:has(' + classes + ')', families.length],
        { timeout: 10000 }
      );
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(img => img.decode()));
      });
    }
    for (const theme of ['original', 'highContrast']) {
      if (theme === 'original' || values.actions) await openGallery();
      if (theme === 'highContrast') {
        await page.setViewportSize({ width: 320, height });
        await page.evaluate(
          attribute => {
            document.documentElement.dir = 'rtl';
            document
              .querySelector('main')
              .setAttribute(attribute, 'highContrast');
          },
          'data-' + kit + '-theme'
        );
      }
      const label = [kit, browser.browserType().name(), app, theme].join(' ');
      if (kit !== 'kit95')
        assert.equal(
          await page
            .locator('[class*="kit95-"], [style*="--kit95-"], [id^="kit95-"]')
            .count(),
          0,
          label + ' leaked Kit95 markup'
        );
      const material = await page
        .locator('main')
        .evaluate(
          (main, token) =>
            getComputedStyle(main).getPropertyValue(token).trim(),
          '--' + kit + '-material'
        );
      assert.ok(material, label + ' missing theme');
      if (theme === 'highContrast')
        assert.notEqual(
          material,
          result.original.material,
          label + ' theme did not change'
        );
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
      const boxes = await page.locator('[data-family]').evaluateAll(
        (nodes, selector) =>
          Object.fromEntries(
            nodes.map(el => [
              el.dataset.family,
              [...el.querySelectorAll(selector)]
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
          ),
        classes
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
        .locator(`.${kit}-progress-bar__value`)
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
        .locator(`.${kit}-date-picker`)
        .evaluate(root => {
          const style = getComputedStyle(root);
          return [
            style.marginBlockStart,
            style.marginInlineStart,
            style.marginInlineEnd
          ];
        });
      const inset = kit === 'kit95' || kit === 'kit2000';
      const side = theme === 'original' ? '20px' : '13px';
      assert.deepEqual(
        margins,
        inset ? ['20px', side, side] : ['0px', '0px', '0px'],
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
      result[theme] = { tree, png, boxes, material };
      if (values.actions) {
        await checkActions(page, theme === 'highContrast', kit);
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
const names = values['all-browsers']
  ? ['chromium', 'firefox', 'webkit']
  : ['chromium'];
const apps = ['html', 'react', 'vue', 'solid', 'svelte', 'angular'];
using scratch = new DisposableStack();
const roots = new Map();
for (const app of apps) {
  const root = scratch.use(
    mkdtempDisposableSync(join(examples, app, 'gallery-'))
  ).path;
  const kit = values.kit ? unpackKit(root, values.kit) : 'kit95';
  await compile(app, root, kit);
  roots.set(app, { root, kit });
}
for (const name of names) {
  const browser = await engines[name].launch(
    name === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}
  );
  try {
    let reference;
    for (const [app, { root, kit }] of roots) {
      const current = await compare(browser, app, root, reference, kit);
      reference ??= current;
      console.log(name, kit, app, families.length, 'families in two themes');
    }
  } finally {
    await browser.close();
  }
}
