import { copyFileSync } from 'node:fs';
import { join } from 'node:path';

import { needsLinking } from '@angular/compiler-cli/linker';
import linker from '@angular/compiler-cli/linker/babel';
import { transformAsync } from '@babel/core';

import { runPackageManager } from '../../../../scripts/portable.mjs';

// Compile templates ahead of time, then link Angular's partially compiled
// dependencies while Vite bundles the same client entry as the other builds.
export function compileAngular(root) {
  runPackageManager('pnpm', ['exec', 'ngc', '-p', root], {
    cwd: import.meta.dirname,
    stdio: 'inherit'
  });
  copyFileSync(join(root, 'compiled/angular.js'), join(root, 'mount.jsx'));
  return {
    define: {
      ngDevMode: 'false',
      ngJitMode: 'false',
      ngI18nClosureMode: 'false'
    },
    plugins: [
      {
        name: 'link-angular',
        async transform(code, id) {
          if (!needsLinking(id, code)) return;
          const result = await transformAsync(code, {
            filename: id,
            plugins: [linker],
            babelrc: false,
            configFile: false
          });
          return result.code;
        }
      }
    ]
  };
}
