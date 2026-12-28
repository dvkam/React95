import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { compileAngular } from '../compile-angular.mjs';

export async function buildAngularIsland(root) {
  const fixtures = import.meta.dirname;
  copyFileSync(join(fixtures, 'angular.ts'), join(root, 'angular.ts'));
  copyFileSync(join(fixtures, 'client.js'), join(root, 'client.jsx'));
  const options = compileAngular(root);
  options.define.ngServerMode = 'false';
  // Keep the server DOM and Angular's server globals out of the other builds.
  const { stdout: html } = await promisify(execFile)(
    process.execPath,
    [join(fixtures, 'server.mjs'), join(root, 'compiled/angular.js')],
    { encoding: 'utf8' }
  );
  // Angular checks for its integrity comment directly under body, even when
  // the hydrated component lives deeper in the document.
  const body = /<body>(<!--nghm-->)([\s\S]*?)<\/body>/.exec(html);
  assert.ok(body?.[2].includes('ngh='), 'Angular omitted hydration metadata');
  const [, marker, markup] = body;
  options.plugins.push({
    name: 'angular-hydration-marker',
    transformIndexHtml(template) {
      return template.replace('<body>', '<body>' + marker);
    }
  });
  return { options, markup };
}
