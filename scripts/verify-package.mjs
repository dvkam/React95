import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const distDir = resolve(rootDir, 'dist');

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

const distFiles = walk(distDir);

// 1. ESM-only output, no react/jsx-runtime imports
const cjsOrMjs = distFiles.filter(
  file => file.endsWith('.cjs') || file.endsWith('.mjs')
);
assert.deepEqual(cjsOrMjs, [], `Unexpected CJS/MJS files: ${cjsOrMjs}`);

const jsxRuntimeRefs = distFiles.filter(
  file =>
    file.endsWith('.js') &&
    readFileSync(file, 'utf8').includes('react/jsx-runtime')
);
assert.deepEqual(
  jsxRuntimeRefs,
  [],
  `Unexpected react/jsx-runtime imports: ${jsxRuntimeRefs}`
);

const nonDefaultReactImports = distFiles.filter(
  file =>
    file.endsWith('.js') &&
    /import\s+(?:[^'"]*\{[^}]*\}|\*\s+as\s+\w+)\s+from\s+['"]react(?:-dom)?['"]/.test(
      readFileSync(file, 'utf8')
    )
);
assert.deepEqual(
  nonDefaultReactImports,
  [],
  `Unexpected named/namespace react imports (breaks React 16.8 CJS ESM interop): ${nonDefaultReactImports}`
);

// 2. No duplicate theme declarations under dist/common/themes
const commonThemeFiles = readdirSync(join(distDir, 'common/themes')).sort();
assert.deepEqual(
  commonThemeFiles,
  ['types.d.ts', 'types.d.ts.map'],
  `Unexpected files in dist/common/themes: ${commonThemeFiles}`
);

// 3. Verify packed tarball in an isolated consumer with native Node ESM,
//    default Vite SSR (no ssr.noExternal override), and TypeScript 7.1
const workDir = join(tmpdir(), `react95-verify-${process.pid}-${Date.now()}`);
const consumerDir = join(workDir, 'consumer');
const consumerNodeModules = join(consumerDir, 'node_modules');

try {
  mkdirSync(join(consumerDir, 'src'), { recursive: true });
  mkdirSync(consumerNodeModules, { recursive: true });

  const tgzOutput = execFileSync(
    'pnpm',
    ['pack', '--pack-destination', workDir],
    { cwd: rootDir, encoding: 'utf8' }
  );
  const tgzFile = readdirSync(workDir).find(file => file.endsWith('.tgz'));
  assert.ok(tgzFile, `pnpm pack did not produce a tarball:\n${tgzOutput}`);

  const pkgDir = join(consumerNodeModules, 'react95');
  mkdirSync(pkgDir, { recursive: true });
  execFileSync(
    'tar',
    ['-xzf', join(workDir, tgzFile), '--strip-components=1', '-C', pkgDir],
    { cwd: workDir }
  );

  for (const dep of [
    'react',
    'react-dom',
    'styled-components',
    '@types',
    'typescript',
    'vite'
  ]) {
    const srcDep = join(rootDir, 'node_modules', dep);
    if (existsSync(srcDep)) {
      symlinkSync(srcDep, join(consumerNodeModules, dep), 'dir');
    }
  }

  writeFileSync(
    join(consumerDir, 'package.json'),
    JSON.stringify({ name: 'react95-verify-consumer', type: 'module' }, null, 2)
  );

  writeFileSync(
    join(consumerDir, 'src/runtime-check.mjs'),
    `import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server.js';
import { ThemeProvider } from 'styled-components';
import * as react95 from 'react95';
import themes from 'react95/themes';
import original from 'react95/themes/original';
import originalJs from 'react95/themes/original.js';
import originalDist from 'react95/dist/themes/original';
import originalDistJs from 'react95/dist/themes/original.js';

assert.equal(Object.keys(themes).length, 59);
assert.deepEqual(original, themes.original);
assert.deepEqual(originalJs, themes.original);
assert.deepEqual(originalDist, themes.original);
assert.deepEqual(originalDistJs, themes.original);

for (const asset of [
  'react95/fonts/ms_sans_serif.woff2',
  'react95/dist/fonts/ms_sans_serif.woff2',
  'react95/images/logo.png',
  'react95/dist/images/logo.png'
]) {
  assert.ok(existsSync(fileURLToPath(import.meta.resolve(asset))), asset);
}

const html = renderToStaticMarkup(
  React.createElement(
    ThemeProvider,
    { theme: original },
    React.createElement(
      react95.Window,
      null,
      React.createElement(react95.WindowHeader, null, 'Title'),
      React.createElement(
        react95.WindowContent,
        null,
        React.createElement(react95.Anchor, { href: 'https://example.com' }, 'Link'),
        React.createElement(react95.Button, null, 'Click'),
        React.createElement(react95.Slider, { defaultValue: 50 })
      )
    )
  )
);
assert.ok(html.includes('Title') && html.includes('Link') && html.includes('Click'));
`
  );

  // Native Node ESM runtime check
  execFileSync(process.execPath, ['src/runtime-check.mjs'], {
    cwd: consumerDir,
    stdio: 'inherit'
  });

  // Default Vite SSR build (no ssr.noExternal override) + Node execution
  const viteBin = join(rootDir, 'node_modules/.bin/vite');
  execFileSync(
    viteBin,
    ['build', '--ssr', 'src/runtime-check.mjs', '--outDir', 'dist-ssr'],
    { cwd: consumerDir, stdio: 'inherit' }
  );
  execFileSync(process.execPath, ['dist-ssr/runtime-check.js'], {
    cwd: consumerDir,
    stdio: 'inherit'
  });

  // React 16.8 floor regression check: CJS `module.exports = React` with no
  // statically analyzable named exports under native Node ESM and default Vite SSR
  const floorDir = join(workDir, 'consumer-react16-floor');
  const floorNodeModules = join(floorDir, 'node_modules');
  mkdirSync(join(floorDir, 'src'), { recursive: true });
  mkdirSync(join(floorNodeModules, 'react'), { recursive: true });
  symlinkSync(pkgDir, join(floorNodeModules, 'react95'), 'dir');
  for (const dep of ['react-dom', 'styled-components', 'vite']) {
    const srcDep = join(rootDir, 'node_modules', dep);
    if (existsSync(srcDep)) {
      symlinkSync(srcDep, join(floorNodeModules, dep), 'dir');
    }
  }
  const realReactPath = join(rootDir, 'node_modules', 'react');
  writeFileSync(
    join(floorNodeModules, 'react/package.json'),
    JSON.stringify({ name: 'react', version: '16.8.0', main: 'index.js' })
  );
  writeFileSync(
    join(floorNodeModules, 'react/index.js'),
    `const r = require(${JSON.stringify(realReactPath)});\nmodule.exports = Object.assign({}, r);\n`
  );
  writeFileSync(
    join(floorDir, 'package.json'),
    JSON.stringify({ name: 'react95-floor-consumer', type: 'module' }, null, 2)
  );
  writeFileSync(
    join(floorDir, 'src/runtime-check.mjs'),
    readFileSync(join(consumerDir, 'src/runtime-check.mjs'), 'utf8')
  );
  execFileSync(process.execPath, ['src/runtime-check.mjs'], {
    cwd: floorDir,
    stdio: 'inherit'
  });
  execFileSync(
    viteBin,
    ['build', '--ssr', 'src/runtime-check.mjs', '--outDir', 'dist-ssr'],
    { cwd: floorDir, stdio: 'inherit' }
  );
  execFileSync(process.execPath, ['dist-ssr/runtime-check.js'], {
    cwd: floorDir,
    stdio: 'inherit'
  });

  // TypeScript 7.1 checks (nodenext + bundler, including react95/dist/types)
  writeFileSync(
    join(consumerDir, 'src/types-check.tsx'),
    `import React from 'react';
import { ThemeProvider } from 'styled-components';
import { Anchor, Button, type ButtonProps, Window } from 'react95';
import type { Color, Theme } from 'react95/types';
import type { Theme as DistTheme, WindowsTheme } from 'react95/dist/types';
import themes from 'react95/themes';
import original from 'react95/themes/original';
import originalDist from 'react95/dist/themes/original';

const color: Color = original.material;
const t1: Theme = themes.original;
const t2: DistTheme = originalDist;
const props: ButtonProps = { primary: true };
type _W = WindowsTheme;

export function App() {
  return (
    <ThemeProvider theme={t1 || t2}>
      <Window data-color={color}>
        <Anchor href='#'>Link</Anchor>
        <Button {...props}>OK</Button>
      </Window>
    </ThemeProvider>
  );
}
`
  );

  const tscBin = join(rootDir, 'node_modules/.bin/tsc');
  for (const mode of ['nodenext', 'bundler']) {
    const cfg = join(consumerDir, `tsconfig.${mode}.json`);
    writeFileSync(
      cfg,
      JSON.stringify({
        compilerOptions: {
          target: 'ES2026',
          lib: ['ES2026', 'DOM'],
          module: mode === 'nodenext' ? 'nodenext' : 'ESNext',
          moduleResolution: mode,
          jsx: 'react',
          strict: true,
          noEmit: true,
          skipLibCheck: true
        },
        include: ['src/types-check.tsx']
      })
    );
    execFileSync(tscBin, ['-p', cfg], { cwd: consumerDir, stdio: 'inherit' });
  }

  console.log('verify-package: all checks passed');
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
