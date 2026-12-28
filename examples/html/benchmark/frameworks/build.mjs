import assert from 'node:assert/strict';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import solid from '@solidjs/vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import vue from '@vitejs/plugin-vue';

import { linkDirectory } from '../../../../scripts/portable.mjs';
import { compileAngular } from './compile-angular.mjs';

const fixtures = import.meta.dirname;
const peers = {
  vue: ['vue'],
  svelte: ['svelte'],
  solid: ['solid-js', '@solidjs'],
  angular: ['@angular', 'rxjs', 'tslib']
};

export const frameworks = Object.keys(peers);

// Compile the same native fields into each store. This page needs only a
// native number input, the two step buttons and the shipping checkbox.
function withOrderForm(root, source) {
  const html = readFileSync(join(fixtures, '../../index.html'), 'utf8');
  const form = /<form>[\s\S]*?<\/form>/.exec(html)?.[0];
  const template = readFileSync(join(fixtures, source), 'utf8');
  assert.ok(form && template.includes('<form></form>'));
  writeFileSync(
    join(root, source),
    template.replace('<form></form>', () => form)
  );
}

export function prepare(root, name, shell = false) {
  function copy(file, target = file) {
    copyFileSync(join(fixtures, file), join(root, target));
  }
  for (const peer of peers[name]) {
    linkDirectory(
      join(fixtures, 'node_modules', peer),
      join(root, 'node_modules', peer)
    );
  }
  copy('client.js', 'client.jsx');
  copy('departments.js');
  copy('package.json');

  switch (name) {
    case 'vue':
      if (shell)
        writeFileSync(
          join(root, 'Store.vue'),
          '<template><p>Store</p></template>'
        );
      else withOrderForm(root, 'Store.vue');
      copy('vue.js', 'mount.jsx');
      return { plugins: [vue()] };
    case 'svelte':
      if (shell) writeFileSync(join(root, 'Store.svelte'), '<p>Store</p>');
      else withOrderForm(root, 'Store.svelte');
      copy('svelte.js', 'mount.jsx');
      return { plugins: [svelte({ configFile: false })] };
    case 'solid':
      if (shell)
        writeFileSync(
          join(root, 'Store.jsx'),
          'export function Store(){return <p>Store</p>}'
        );
      else withOrderForm(root, 'Store.jsx');
      copy('solid.js', 'mount.jsx');
      return { plugins: [solid()] };
    case 'angular':
      if (shell) {
        writeFileSync(
          join(root, 'angular.ts'),
          `import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
@Component({selector: 'main', template: '<p>Store</p>'})
class Store {}
export function mountStore() { return bootstrapApplication(Store); }`
        );
      } else {
        withOrderForm(root, 'angular.component.html');
        copy('angular.ts');
      }
      copy('tsconfig.angular.json', 'tsconfig.json');
      return compileAngular(root);
    default:
      throw new Error('Unknown framework: ' + name);
  }
}
