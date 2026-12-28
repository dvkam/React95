import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { runPackageManager } from './portable.mjs';

// Each framework owns the host. Kit95 owns the content inside it.
// Generate the same list from the package inventory for all five clients.
export function writeHost(app, root, samples) {
  const write = (file, source) => writeFileSync(join(root, file), source);
  const each = render =>
    samples.map(({ slug, name }, i) => render(slug, name, i)).join('\n');
  const imports = each(
    (slug, name) => `import {${name}} from 'kit95/${slug}/dom';`
  );
  const settings = JSON.stringify(samples.map(s => s.options));
  const options = `
    const settings = JSON.parse(${JSON.stringify(settings)});
    settings[${samples.findIndex(s => s.slug === 'file-drop-field')}].onPick = (result${app === 'angular' ? ': {accepted:File[]}' : ''}) => {
      const host = document.querySelector('main');
      if (host) host.dataset['picked'] = (host.dataset['picked'] || '') + result.accepted[0]?.name;
    };
    settings[${samples.findIndex(s => s.slug === 'button')}].onClick = () => {
      const host = document.querySelector('main');
      if (host) host.dataset['pressed'] = String(Number(host.dataset['pressed'] || 0) + 1);
    };
  `;
  const client = `
    import 'kit95/themes/original.css';
    import 'kit95/controls.css';
  `;
  if (app === 'html') {
    write(
      'server.js',
      `export const html = ${JSON.stringify(each(slug => `<div data-control="${slug}"></div>`))};`
    );
    write(
      'client.js',
      `${client}
    ${imports}
    ${options}
    import {hydrateControl} from 'kit95/hydrate';
    ${each((slug, name, i) => `hydrateControl(document.querySelector('[data-control="${slug}"]'),${name},settings[${i}]);`)}
    `
    );
  }
  if (app === 'vue') {
    write(
      'app.js',
      `${imports}
      import {createSSRApp,h,shallowRef} from 'vue';
      import {useHydratedControl} from 'kit95/hydrate/vue';
      export function create(){
        return createSSRApp({setup(){
          ${options}
          ${each((_, name, i) => `const el${i}=shallowRef();useHydratedControl(el${i},${name},()=>settings[${i}]);`)}
          return ()=>h('section',[
            ${each((slug, _, i) => `h('div',{'data-control':'${slug}',ref:el${i}}),`)}
          ]);
        }});
      }`
    );
    write(
      'server.js',
      `import {renderToString} from 'vue/server-renderer';
      import {create} from './app.js';
      export const html=await renderToString(create());`
    );
    write(
      'client.js',
      `${client}
      import {create} from './app.js';
      create().mount('main');`
    );
  }
  if (app === 'solid') {
    write(
      'App.jsx',
      `${imports}
      import {createHydratedControl} from 'kit95/hydrate/solid';
      export default function App(){
        ${options}
        ${each((_, name, i) => `const attach${i}=createHydratedControl(${name},()=>settings[${i}]);`)}
        return <section>${each((slug, _, i) => `<div data-control="${slug}" ref={attach${i}} />`)}</section>
      }`
    );
    write(
      'server.js',
      `import {generateHydrationScript,renderToString} from '@solidjs/web';
      import App from './App.jsx';
      export const html=await renderToString(App);
      export const bootstrap=generateHydrationScript();`
    );
    write(
      'client.js',
      `${client}
      import {hydrate} from '@solidjs/web';
      import App from './App.jsx';
      hydrate(App,document.querySelector('main'));`
    );
  }
  if (app === 'svelte') {
    write(
      'App.svelte',
      `<script>
      ${imports}
      import {attachHydratedControl} from 'kit95/hydrate/svelte';
      ${options}
      ${each((_, name, i) => `const attach${i}=attachHydratedControl(${name},()=>settings[${i}]);`)}
    </script>
    <section>${each((slug, _, i) => `<div data-control="${slug}" {@attach attach${i}}></div>`)}</section>`
    );
    write(
      'server.js',
      `import {render} from 'svelte/server';
      import App from './App.svelte';
      export const html=(await render(App)).body;`
    );
    write(
      'client.js',
      `${client}
      import {hydrate} from 'svelte';
      import App from './App.svelte';
      hydrate(App,{target:document.querySelector('main')});`
    );
  }
  if (app === 'angular') {
    write(
      'app.ts',
      `${imports}
      import {Component,ElementRef,viewChild} from '@angular/core';
      import {connectHydratedControl} from 'kit95/hydrate/angular';
      @Component({selector:'main',templateUrl:'./app.html'})
      export class App {
        ${each((_, name, i) => `readonly el${i}=viewChild<ElementRef<HTMLElement>>('el${i}');`)}
        constructor(){
          ${options}
          ${each((_, name, i) => `connectHydratedControl(this.el${i},${name},()=>settings[${i}]);`)}
        }
      }`
    );
    write(
      'app.html',
      each((slug, _, i) => `<div data-control="${slug}" #el${i}></div>`)
    );
    write(
      'tsconfig.json',
      JSON.stringify({
        extends: '../tsconfig.json',
        compilerOptions: { types: [], rootDir: '.', outDir: 'compiled' },
        files: ['app.ts']
      })
    );
    runPackageManager('pnpm', ['exec', 'ngc', '-p', 'tsconfig.json'], {
      cwd: root,
      stdio: 'inherit'
    });
    const shared = `import '@angular/compiler';
      import {enableProdMode} from '@angular/core';
      import {bootstrapApplication,provideClientHydration} from '@angular/platform-browser';
      import {App} from './compiled/app.js';
      enableProdMode();`;
    write(
      'server.js',
      `${shared}
      import {provideServerRendering,renderApplication} from '@angular/platform-server';
      export const render=document=>renderApplication(
        context=>bootstrapApplication(App,{providers:[provideServerRendering(),provideClientHydration()]},context),
        {document,url:'http://localhost/',allowedHosts:['localhost']});`
    );
    write(
      'client.js',
      `${client}
      ${shared}
      await bootstrapApplication(App,{providers:[provideClientHydration()]});`
    );
  }
}
