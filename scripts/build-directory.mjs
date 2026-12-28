import {
  copyFileSync,
  mkdtempDisposableSync,
  readFileSync,
  readdirSync,
  writeFileSync
} from 'node:fs';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'vite';

import { renderSearch } from '../examples/directory/form.mjs';
import { runPackageManager } from './portable.mjs';

const directory = join(import.meta.dirname, '../examples/directory');

export async function buildDirectory(examples, app, strategy) {
  const host = join(examples, app);
  using scratch = mkdtempDisposableSync(join(host, 'directory-'));
  const root = scratch.path;
  const read = path => readFileSync(join(directory, path), 'utf8');
  const write = (path, data) => writeFileSync(join(root, path), data);
  const copy = (source, target = source) =>
    copyFileSync(join(directory, source), join(root, target));
  const run = (...args) =>
    runPackageManager('pnpm', ['exec', ...args], {
      cwd: root,
      stdio: ['ignore', 'inherit', 'inherit']
    });

  const progressive = strategy === 'progressive';
  if (progressive && app !== 'html')
    throw new Error('Use HTML for the shared search form');
  copy('lookup.ts');
  copy('matches.ts');
  copy('style.css');
  if (progressive) copy('form.css');
  copy((progressive ? 'enhance' : app) + '.ts', 'main.ts');
  copy('field.ts');
  if (strategy === 'lookup' || progressive) copy('strategy.ts');
  else
    write(
      'strategy.ts',
      `export const waitForPause = ${strategy === 'pause'};export const reuseResults = false;`
    );
  if (app === 'svelte') copy('Invite.svelte');

  let output = join(root, 'dist');
  if (app === 'angular') {
    // Compile the actual Angular application ahead of time. Keep the compiler off the wire.
    const config = JSON.parse(readFileSync(join(host, 'angular.json'), 'utf8'));
    const project = Object.values(config.projects)[0];
    project.sourceRoot = '.';
    const build = project.architect.build;
    build.options = {
      browser: 'main.ts',
      index: 'index.html',
      styles: ['style.css'],
      outputPath: 'dist',
      tsConfig: 'tsconfig.json'
    };
    build.configurations.production.optimization = {
      styles: { inlineCritical: false }
    };
    write('angular.json', JSON.stringify(config));
    write(
      'tsconfig.json',
      JSON.stringify({
        extends: '../tsconfig.json',
        compilerOptions: { types: [] },
        files: ['main.ts']
      })
    );
    write(
      'index.html',
      read('index.html')
        .replace(/<link rel="stylesheet".*?>/, '')
        .replace(/<script.*?<\/script>/, '')
    );
    run('ng', 'build', '--no-progress');
    output = join(output, 'browser');
  } else {
    if (progressive)
      write(
        'index.html',
        read('index.html').replace('./style.css', './form.css')
      );
    else copy('index.html');
    if (strategy === 'lookup' || progressive) {
      if (app === 'svelte') {
        write(
          'tsconfig.json',
          JSON.stringify({
            extends: '../tsconfig.svelte-check.json',
            include: ['*.ts', '*.svelte']
          })
        );
        run('svelte-check', '--tsconfig', './tsconfig.json');
      } else
        run(
          'tsc',
          '--ignoreConfig',
          '--noEmit',
          '--target',
          'es2026',
          '--module',
          'preserve',
          '--strict',
          '--types',
          'vite/client',
          'main.ts'
        );
    }
    await build({
      root,
      configFile: app === 'svelte' ? join(host, 'vite.config.ts') : false,
      logLevel: 'error',
      build: {
        target: 'es2026',
        modulePreload: false
      }
    });
  }
  const assets = new Map([['/', readFileSync(join(output, 'index.html'))]]);
  for (const name of readdirSync(output, { recursive: true })) {
    if (/\.(css|js)$/.test(name))
      assets.set(
        '/' + name.split(sep).join('/'),
        readFileSync(join(output, name))
      );
  }
  if (progressive) {
    write('server.mjs', "export * from 'kit95/fields/server';");
    const fields = await import(pathToFileURL(join(root, 'server.mjs')).href);
    return formAssets(assets, fields);
  }
  return assets;
}

// Inline this single-page example's compiled assets once. Personal data stays
// outside the script and stylesheet. Search results work without JavaScript.
function formAssets(assets, fields) {
  const asset = extension => {
    const keys = [...assets.keys()].filter(name => name.endsWith(extension));
    if (keys.length !== 1)
      throw new Error('Expected one ' + extension + ' bundle');
    return assets.get(keys[0]).toString();
  };
  const script = asset('.js');
  const css = asset('.css');
  if (/<\/script/i.test(script) || /<\/style/i.test(css))
    throw new Error('Expected inline-safe compiled assets');
  const html = assets
    .get('/')
    .toString()
    .replace(/<link rel="stylesheet".*?>/, () => '<style>' + css + '</style>')
    .replace(/<script .*?<\/script>/, '');
  return new Map([
    [
      '/',
      path => {
        const query = new URL(path, 'http://localhost').searchParams;
        return html.replace(
          '<app-root></app-root>',
          () =>
            '<app-root>' +
            renderSearch(fields, query) +
            '</app-root>' +
            (query.size ? '' : '<script type="module">' + script + '</script>')
        );
      }
    ]
  ]);
}
