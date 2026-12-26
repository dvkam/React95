import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  execNodeCli,
  extractTarGz,
  linkDirectory,
  removeDir,
  resolvePackageBin,
  runPackageManager
} from './portable.mjs';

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

// 1. ESM-only output
const cjsOrMjs = distFiles.filter(
  file => file.endsWith('.cjs') || file.endsWith('.mjs')
);
assert.deepEqual(cjsOrMjs, [], `Unexpected CJS/MJS files: ${cjsOrMjs}`);

// 2. No duplicate theme declarations under dist/common/themes
const commonThemeFiles = readdirSync(join(distDir, 'common', 'themes')).sort();
assert.deepEqual(
  commonThemeFiles,
  ['css.d.ts', 'css.d.ts.map', 'types.d.ts', 'types.d.ts.map'],
  `Unexpected files in dist/common/themes: ${commonThemeFiles.join(', ')}`
);

// 3. Verify packed tarball in an isolated consumer with native Node ESM,
//    default Vite SSR (no ssr.noExternal override), and TypeScript 7.1
const workDir = mkdtempSync(
  join(realpathSync.native(tmpdir()), 'react95 verify ')
);
const consumerDir = join(workDir, 'consumer');
const consumerNodeModules = join(consumerDir, 'node_modules');

try {
  mkdirSync(join(consumerDir, 'src'), { recursive: true });
  mkdirSync(consumerNodeModules, { recursive: true });

  const tgzOutput = runPackageManager(
    'pnpm',
    ['pack', '--pack-destination', workDir],
    { cwd: rootDir, encoding: 'utf8' }
  );
  const tgzFile = readdirSync(workDir).find(file => file.endsWith('.tgz'));
  assert.ok(
    tgzFile,
    `pnpm pack did not produce a tarball:\n${String(tgzOutput)}`
  );

  const pkgDir = join(consumerNodeModules, 'react95');
  extractTarGz(join(workDir, tgzFile), pkgDir, { strip: 1 });

  for (const dep of [
    'react',
    'react-dom',
    'styled-components',
    'typescript',
    'vite'
  ]) {
    const srcDep = join(rootDir, 'node_modules', dep);
    if (existsSync(srcDep)) {
      linkDirectory(srcDep, join(consumerNodeModules, dep));
    }
  }
  const srcTypesDir = join(rootDir, 'node_modules', '@types');
  if (existsSync(srcTypesDir)) {
    const consumerTypesDir = join(consumerNodeModules, '@types');
    mkdirSync(consumerTypesDir, { recursive: true });
    for (const entry of readdirSync(srcTypesDir)) {
      linkDirectory(join(srcTypesDir, entry), join(consumerTypesDir, entry));
    }
  }

  writeFileSync(
    join(consumerDir, 'package.json'),
    JSON.stringify({ name: 'react95-verify-consumer', type: 'module' }, null, 2)
  );

  writeFileSync(
    join(consumerDir, 'src/runtime-check.mjs'),
    `import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import styledModule, { ServerStyleSheet, ThemeProvider } from 'styled-components';
import * as react95 from 'react95';
import {
  ANCHOR_CLASS_NAME as standaloneAnchorClassName,
  Anchor as StandaloneAnchor
} from 'react95/anchor';
import {
  NUMBER_INPUT_CLASS_NAME as standaloneNumberInputClassName,
  NumberInput as StandaloneNumberInput
} from 'react95/number-input';
import { Tab, TabBody, Tabs } from 'react95/tabs';
import {
  BUTTON_CLASS_NAME as standaloneButtonClassName,
  Button as StandaloneButton,
  StyledButton as StandaloneStyledButton
} from 'react95/button';
import {
  WINDOW_CLASS_NAME as standaloneWindowClassName,
  WINDOW_CONTENT_CLASS_NAME as standaloneWindowContentClassName,
  WINDOW_HEADER_CLASS_NAME as standaloneWindowHeaderClassName,
  WINDOW_RESIZE_HANDLE_CLASS_NAME as standaloneWindowResizeHandleClassName,
  Window as StandaloneWindow,
  WindowContent as StandaloneWindowContent,
  WindowHeader as StandaloneWindowHeader
} from 'react95/window';
import {
  GROUP_BOX_CLASS_NAME as standaloneGroupBoxClassName,
  GROUP_BOX_LEGEND_CLASS_NAME as standaloneGroupBoxLegendClassName,
  GroupBox as StandaloneGroupBox
} from 'react95/groupbox';
import {
  SCROLL_VIEW_CLASS_NAME as standaloneScrollViewClassName,
  SCROLL_VIEW_CONTENT_CLASS_NAME as standaloneScrollViewContentClassName,
  ScrollView as StandaloneScrollView
} from 'react95/scrollview';
import themes from 'react95/themes';
import {
  THEME_ATTRIBUTE,
  cssVarTheme,
  themeCssVars,
  themeToCss,
  themesToCss
} from 'react95/themes/css';
import {
  themeToCss as distThemeToCss,
  themesToCss as distThemesToCss
} from 'react95/dist/themes/css';
import original from 'react95/themes/original';
import originalJs from 'react95/themes/original.js';
import originalDist from 'react95/dist/themes/original';
import originalDistJs from 'react95/dist/themes/original.js';

const styled =
  typeof styledModule === 'function' ? styledModule : styledModule.default;
const tabsTree = components => React.createElement(
  components.Tabs, { value: 1 },
  React.createElement(components.Tab, { value: 1 }, 'Settings')
);
const CustomTabs = styled(react95.Tabs)\`margin-top:24px;\`;
const CustomTab = styled(react95.Tab)\`padding:12px 24px;\`;
const CustomTabBody = styled(react95.TabBody)\`padding:32px;\`;
const tabsSheet = new ServerStyleSheet();
try {
  const rootTabs = renderToStaticMarkup(
    tabsSheet.collectStyles(
      React.createElement(
        'div',
        null,
        React.createElement(
          ThemeProvider,
          { theme: original },
          React.createElement(
            CustomTabs,
            { value: 1 },
            React.createElement(CustomTab, { value: 1 }, 'Settings')
          ),
          React.createElement(CustomTabBody, null, 'Panel')
        ),
        React.createElement(
          ThemeProvider,
          { theme: themes.blue },
          tabsTree(react95),
          React.createElement(react95.TabBody, null, 'Blue panel')
        )
      )
    )
  );
  const tabsStyleTags = tabsSheet.getStyleTags();
  assert.ok(!rootTabs.includes('<style'));
  assert.ok(tabsStyleTags.includes('.react95-tab-row'));
  assert.ok(tabsStyleTags.includes('--react95-material:' + original.material));
  assert.equal((tabsStyleTags.match(/padding-block:\\s*4px 6px/g) ?? []).length, 1);
  assert.ok(
    tabsStyleTags.indexOf('padding-block:4px 6px') <
      tabsStyleTags.indexOf('margin-top:24px')
  );
  assert.ok(
    tabsStyleTags.indexOf('padding:8px 16px') <
      tabsStyleTags.indexOf('padding:12px 24px')
  );
  assert.ok(
    tabsStyleTags.indexOf('padding:16px') <
      tabsStyleTags.indexOf('padding:32px')
  );
  assert.equal((tabsStyleTags.match(/\\[hidden\\]\\{display:none;\\}/g) ?? []).length, 2);
} finally {
  tabsSheet.seal();
}
const standaloneTabs = renderToStaticMarkup(tabsTree({ Tab, Tabs }));
assert.ok(standaloneTabs.includes('aria-selected="true"'));
assert.ok(!standaloneTabs.includes('<style'));
assert.ok(renderToStaticMarkup(React.createElement(TabBody)).includes('react95-tab-body'));
const themeNames = Object.keys(themes);
assert.equal(themeNames.length, 59);
assert.equal(THEME_ATTRIBUTE, 'data-react95-theme');
assert.equal(cssVarTheme.material, 'var(--react95-material)');
assert.equal(themeCssVars.material, '--react95-material');
assert.equal(themeToCss, distThemeToCss);
assert.equal(themesToCss, distThemesToCss);
assert.equal(react95.themeToCss, themeToCss);
assert.equal(react95.themesToCss, themesToCss);
assert.deepEqual(original, themes.original);
assert.deepEqual(originalJs, themes.original);
assert.deepEqual(originalDist, themes.original);
assert.deepEqual(originalDistJs, themes.original);

assert.equal(standaloneAnchorClassName, 'react95-anchor');
assert.equal(react95.ANCHOR_CLASS_NAME, 'react95-anchor');
assert.notEqual(react95.Anchor, StandaloneAnchor);
assert.equal(standaloneButtonClassName, 'react95-button');
assert.equal(react95.BUTTON_CLASS_NAME, 'react95-button');
assert.equal(StandaloneStyledButton, StandaloneButton);
assert.equal(react95.StyledButton, react95.Button);
assert.notEqual(react95.Button, StandaloneButton);
assert.equal(standaloneGroupBoxClassName, 'react95-groupbox');
assert.equal(standaloneGroupBoxLegendClassName, 'react95-groupbox-legend');
assert.equal(react95.GROUP_BOX_CLASS_NAME, 'react95-groupbox');
assert.equal(react95.GROUP_BOX_LEGEND_CLASS_NAME, 'react95-groupbox-legend');
assert.notEqual(react95.GroupBox, StandaloneGroupBox);
assert.equal(standaloneScrollViewClassName, 'react95-scrollview');
assert.equal(standaloneScrollViewContentClassName, 'react95-scrollview-content');
assert.equal(react95.SCROLL_VIEW_CLASS_NAME, 'react95-scrollview');
assert.equal(react95.SCROLL_VIEW_CONTENT_CLASS_NAME, 'react95-scrollview-content');
assert.notEqual(react95.ScrollView, StandaloneScrollView);

assert.equal(standaloneNumberInputClassName, 'react95-number-input');
assert.equal(react95.NUMBER_INPUT_CLASS_NAME, 'react95-number-input');
assert.notEqual(react95.NumberInput, StandaloneNumberInput);
const numberInputSheet = new ServerStyleSheet();
try {
  const CustomNumberInput = styled(react95.NumberInput)\`
    display: flex;
    align-items: flex-start;
    margin-top: 12px;
  \`;
  const customTheme = {
    ...themes.tokyoDark,
    material: 'var(--react95-material-dark)',
    borderDark: 'var(--react95-border-darkest)'
  };
  const rootNumberInputHtml = renderToStaticMarkup(
    numberInputSheet.collectStyles(
      React.createElement(
        'div',
        null,
        React.createElement(
          ThemeProvider,
          { theme: original },
          React.createElement(CustomNumberInput, {
            'aria-label': 'Quantity',
            defaultValue: 3,
            id: 'root-qty',
            min: 0,
            max: 6,
            step: 1.5,
            width: 130
          })
        ),
        React.createElement(
          ThemeProvider,
          { theme: themes.tokyoDark },
          React.createElement(react95.NumberInput, { defaultValue: 4, width: 130 })
        ),
        React.createElement(
          ThemeProvider,
          { theme: customTheme },
          React.createElement(react95.NumberInput, { defaultValue: 5, width: 130 })
        )
      )
    )
  );
  assert.ok(rootNumberInputHtml.includes('react95-number-input'));
  assert.ok(rootNumberInputHtml.includes('aria-label="Increment"'));
  assert.ok(rootNumberInputHtml.includes('aria-label="Decrement"'));
  assert.ok(
    /<input[^>]*aria-label="Quantity"[^>]*id="root-qty"|<input[^>]*id="root-qty"[^>]*aria-label="Quantity"/.test(
      rootNumberInputHtml
    )
  );
  assert.ok(
    rootNumberInputHtml.includes('min="0"') &&
      rootNumberInputHtml.includes('max="6"') &&
      rootNumberInputHtml.includes('step="1.5"')
  );
  assert.ok(!rootNumberInputHtml.includes('<style'));
  const styleTags = numberInputSheet.getStyleTags();
  assert.equal((styleTags.match(/min-height:\\s*36px/g) ?? []).length, 1);
  assert.ok(styleTags.includes(themes.tokyoDark.material));
  assert.ok(styleTags.includes('var(--react95-material-dark)'));
  assert.ok(styleTags.includes('var(--react95-border-darkest)'));
  assert.ok(
    styleTags.indexOf('display:flex') > styleTags.indexOf('display:inline-flex')
  );
} finally {
  numberInputSheet.seal();
}
const standaloneNumberInputHtml = renderToStaticMarkup(
  React.createElement(StandaloneNumberInput, { defaultValue: 3, width: 130 })
);
assert.ok(standaloneNumberInputHtml.includes('react95-number-input'));
assert.ok(!standaloneNumberInputHtml.includes('<style'));

assert.equal(standaloneWindowClassName, 'react95-window');
assert.equal(standaloneWindowHeaderClassName, 'react95-window-header');
assert.equal(standaloneWindowContentClassName, 'react95-window-content');
assert.equal(
  standaloneWindowResizeHandleClassName,
  'react95-window-resize-handle'
);
assert.equal(react95.WINDOW_CLASS_NAME, 'react95-window');
assert.equal(react95.WINDOW_HEADER_CLASS_NAME, 'react95-window-header');
assert.equal(react95.WINDOW_CONTENT_CLASS_NAME, 'react95-window-content');
assert.notEqual(react95.Window, StandaloneWindow);
assert.notEqual(react95.WindowHeader, StandaloneWindowHeader);
assert.notEqual(react95.WindowContent, StandaloneWindowContent);

for (const asset of [
  'react95/reset.css',
  'react95/dist/reset.css',
  'react95/anchor.css',
  'react95/Anchor/Anchor.css',
  'react95/dist/Anchor/Anchor.css',
  'react95/number-input.css',
  'react95/NumberInput/NumberInput.css',
  'react95/dist/NumberInput/NumberInput.css',
  'react95/button.css',
  'react95/Button/Button.css',
  'react95/dist/Button/Button.css',
  'react95/window.css',
  'react95/Window/Window.css',
  'react95/dist/Window/Window.css',
  'react95/groupbox.css',
  'react95/GroupBox/GroupBox.css',
  'react95/dist/GroupBox/GroupBox.css',
  'react95/scrollview.css',
  'react95/ScrollView/ScrollView.css',
  'react95/dist/ScrollView/ScrollView.css',
  'react95/fonts/ms_sans_serif.woff2',
  'react95/dist/fonts/ms_sans_serif.woff2',
  'react95/images/logo.png',
  'react95/dist/images/logo.png'
]) {
  assert.ok(existsSync(fileURLToPath(import.meta.resolve(asset))), asset);
}

const expectedResetCss = \`\${react95.styleReset.trim()}\\n\`;
for (const specifier of ['react95/reset.css', 'react95/dist/reset.css']) {
  const resolvedUrl = new URL(import.meta.resolve(specifier));
  const resolvedPath = fileURLToPath(resolvedUrl);
  assert.ok(resolvedUrl.pathname.endsWith('/dist/reset.css'), specifier);
  assert.equal(readFileSync(resolvedPath, 'utf8'), expectedResetCss, specifier);
}

const verifiedStylesheets = new Set();
for (const name of themeNames) {
  const expectedCss = themeToCss(themes[name]);
  for (const specifier of [
    \`react95/themes/\${name}.css\`,
    \`react95/dist/themes/\${name}.css\`
  ]) {
    const resolvedUrl = new URL(import.meta.resolve(specifier));
    const resolvedPath = fileURLToPath(resolvedUrl);
    assert.ok(
      resolvedUrl.pathname.endsWith(\`/dist/themes/\${name}.css\`),
      specifier
    );
    assert.ok(existsSync(resolvedPath), \`Missing stylesheet for \${specifier}\`);
    assert.equal(readFileSync(resolvedPath, 'utf8'), expectedCss, specifier);
    verifiedStylesheets.add(resolvedPath);
  }
}

const expectedAllCss = themesToCss(themes);
for (const specifier of [
  'react95/themes/all.css',
  'react95/dist/themes/all.css'
]) {
  const resolvedUrl = new URL(import.meta.resolve(specifier));
  const resolvedPath = fileURLToPath(resolvedUrl);
  assert.ok(resolvedUrl.pathname.endsWith('/dist/themes/all.css'), specifier);
  assert.ok(existsSync(resolvedPath), \`Missing stylesheet for \${specifier}\`);
  assert.equal(readFileSync(resolvedPath, 'utf8'), expectedAllCss, specifier);
  verifiedStylesheets.add(resolvedPath);
}
assert.equal(verifiedStylesheets.size, 60);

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
        React.createElement(react95.GroupBox, { label: 'Box' }, 'Inside'),
        React.createElement(react95.ScrollView, null, 'Scrolled'),
        React.createElement(react95.Slider, { defaultValue: 50 })
      )
    )
  )
);
assert.ok(
  html.includes('Title') &&
    html.includes('Link') &&
    html.includes('Click') &&
    html.includes('react95-window') &&
    html.includes('react95-window-header') &&
    html.includes('react95-window-content') &&
    !html.includes('<style') &&
    html.includes('react95-groupbox') &&
    html.includes('react95-scrollview') &&
    html.includes('Scrolled') &&
    html.includes('Inside')
);

const rootDisabledDivHtml = renderToStaticMarkup(
  React.createElement(
    ThemeProvider,
    { theme: original },
    React.createElement(
      react95.Button,
      { as: 'div', disabled: true },
      'Disabled div'
    )
  )
);
assert.ok(
  /^<div\\b[^>]*>/.test(rootDisabledDivHtml) &&
    rootDisabledDivHtml.includes('aria-disabled="true"') &&
    rootDisabledDivHtml.includes('data-disabled=""') &&
    !/^<div\\b[^>]*\\sdisabled(?:=|\\s|>)/.test(rootDisabledDivHtml),
  rootDisabledDivHtml
);

const StyledOverrideWindow = styled(react95.Window)\`
  padding: 20px;
  border: 6px solid rgb(1, 2, 3);
  background: rgb(10, 20, 30);
  box-shadow: none;
\`;
const StyledOverrideWindowHeader = styled(react95.WindowHeader)\`
  height: 42px;
  background: rgb(40, 50, 60);
  color: rgb(250, 251, 252);
\`;
const StyledOverrideWindowContent = styled(react95.WindowContent)\`
  padding: 32px;
\`;
const windowSheet = new ServerStyleSheet();
try {
  const windowSsrHtml = renderToStaticMarkup(
    windowSheet.collectStyles(
      React.createElement(
        'div',
        null,
        React.createElement(
          ThemeProvider,
          { theme: original },
          React.createElement(
            react95.Window,
            null,
            React.createElement(react95.WindowHeader, null, 'Light'),
            React.createElement(react95.WindowContent, null, 'Body A')
          )
        ),
        React.createElement(
          ThemeProvider,
          { theme: themes.tokyoDark },
          React.createElement(
            StyledOverrideWindow,
            null,
            React.createElement(StyledOverrideWindowHeader, null, 'Dark'),
            React.createElement(StyledOverrideWindowContent, null, 'Body B')
          )
        )
      )
    )
  );
  assert.ok(!windowSsrHtml.includes('<style'));
  const windowStyleTags = windowSheet.getStyleTags();
  assert.equal((windowStyleTags.match(/padding:4px;/g) ?? []).length, 1);
  assert.equal((windowStyleTags.match(/line-height:33px;/g) ?? []).length, 1);
  assert.equal((windowStyleTags.match(/padding:16px;/g) ?? []).length, 1);
  assert.ok(
    windowStyleTags.indexOf('padding:20px;') >
      windowStyleTags.indexOf('padding:4px;')
  );
  assert.ok(
    windowStyleTags.indexOf('height:42px;') >
      windowStyleTags.indexOf('line-height:33px;')
  );
  assert.ok(
    windowStyleTags.indexOf('padding:32px;') >
      windowStyleTags.indexOf('padding:16px;')
  );
} finally {
  windowSheet.seal();
}

const groupBoxSheet = new ServerStyleSheet();
try {
  const customTheme = {
    ...themes.tokyoDark,
    material: 'var(--react95-material-dark)',
    borderDark: 'var(--react95-border-darkest)'
  };
  renderToStaticMarkup(
    groupBoxSheet.collectStyles(
      React.createElement(
        'div',
        null,
        React.createElement(
          ThemeProvider,
          { theme: original },
          React.createElement(react95.GroupBox, { label: 'Light' }, 'A')
        ),
        React.createElement(
          ThemeProvider,
          { theme: themes.tokyoDark },
          React.createElement(react95.GroupBox, { label: 'Dark' }, 'B')
        ),
        React.createElement(
          ThemeProvider,
          { theme: customTheme },
          React.createElement(react95.GroupBox, { label: 'Custom' }, 'C')
        )
      )
    )
  );
  const styleTags = groupBoxSheet.getStyleTags();
  assert.equal((styleTags.match(/margin-top:\\s*8px/g) ?? []).length, 1);
  assert.ok(styleTags.includes(themes.tokyoDark.material));
  assert.ok(styleTags.includes('var(--react95-material-dark)'));
  assert.ok(styleTags.includes('var(--react95-border-darkest)'));
  assert.ok(!styleTags.includes('box-sizing:border-box'));
} finally {
  groupBoxSheet.seal();
}

const scrollViewSheet = new ServerStyleSheet();
try {
  const scrollViewHtml = renderToStaticMarkup(
    scrollViewSheet.collectStyles(
      React.createElement(
        ThemeProvider,
        { theme: themes.tokyoDark },
        React.createElement(
          react95.StyledScrollView,
          { as: 'section', shadow: true },
          'Packed Frame'
        ),
        React.createElement(
          react95.ScrollView,
          { as: 'article', shadow: false },
          'Packed View'
        )
      )
    )
  );
  assert.ok(
    scrollViewHtml.includes('<section ') &&
      scrollViewHtml.includes('Packed Frame') &&
      scrollViewHtml.includes('<article ') &&
      scrollViewHtml.includes('data-shadow="false"') &&
      scrollViewHtml.includes('Packed View') &&
      !scrollViewHtml.includes(' as='),
    scrollViewHtml
  );
  const scrollViewStyles = scrollViewSheet.getStyleTags();
  assert.ok(
    scrollViewStyles.includes('var(--react95-border-dark,#848584)') &&
      scrollViewStyles.includes(themes.tokyoDark.borderDark),
    scrollViewStyles
  );
} finally {
  scrollViewSheet.seal();
}
`
  );

  // Native Node ESM runtime check
  execFileSync(process.execPath, ['src/runtime-check.mjs'], {
    cwd: consumerDir,
    stdio: 'inherit'
  });

  // Default Vite SSR build (no ssr.noExternal override) + Node execution
  const viteBin = resolvePackageBin('vite', 'vite');
  execNodeCli(
    viteBin,
    ['build', '--ssr', 'src/runtime-check.mjs', '--outDir', 'dist-ssr'],
    { cwd: consumerDir, stdio: 'inherit' }
  );
  execFileSync(process.execPath, ['dist-ssr/runtime-check.js'], {
    cwd: consumerDir,
    stdio: 'inherit'
  });

  // Vite client build verifying CSS sideEffects keep imported theme stylesheets
  writeFileSync(
    join(consumerDir, 'index.html'),
    '<!doctype html><html><body><script type="module" src="/src/css-entry.js"></script></body></html>'
  );
  writeFileSync(
    join(consumerDir, 'src/css-entry.js'),
    "import 'react95/reset.css';\nimport 'react95/themes/original.css';\nimport 'react95/dist/themes/all.css';\nimport 'react95/anchor.css';\nimport 'react95/number-input.css';\nimport 'react95/button.css';\nimport 'react95/window.css';\nimport 'react95/groupbox.css';\nimport 'react95/scrollview.css';\n"
  );
  execNodeCli(viteBin, ['build', '--outDir', 'dist-client'], {
    cwd: consumerDir,
    stdio: 'inherit'
  });
  const clientAssetsDir = join(consumerDir, 'dist-client', 'assets');
  const bundledCssFiles = readdirSync(clientAssetsDir).filter(file =>
    file.endsWith('.css')
  );
  assert.ok(bundledCssFiles.length > 0, 'Vite client build dropped theme CSS');
  const bundledCss = bundledCssFiles
    .map(file => readFileSync(join(clientAssetsDir, file), 'utf8'))
    .join('\n');
  assert.ok(
    bundledCss.includes('border-collapse:collapse') &&
      bundledCss.includes('react95-number-input') &&
      bundledCss.includes('--react95-material') &&
      bundledCss.includes('data-react95-theme') &&
      bundledCss.includes('react95-anchor') &&
      bundledCss.includes('react95-button') &&
      bundledCss.includes('react95-window-header') &&
      bundledCss.includes('react95-groupbox') &&
      bundledCss.includes('react95-scrollview'),
    'Bundled Vite CSS missing expected reset, --react95-* tokens, or component styles'
  );

  // Standalone react95/button consumer (React + react-dom only, NO styled-components)
  const standaloneButtonDir = join(workDir, 'consumer-standalone-button');
  const standaloneNodeModules = join(standaloneButtonDir, 'node_modules');
  mkdirSync(join(standaloneButtonDir, 'src'), { recursive: true });
  mkdirSync(standaloneNodeModules, { recursive: true });
  const standalonePkgDir = join(standaloneNodeModules, 'react95');
  extractTarGz(join(workDir, tgzFile), standalonePkgDir, { strip: 1 });
  for (const dep of ['react', 'react-dom']) {
    linkDirectory(
      join(rootDir, 'node_modules', dep),
      join(standaloneNodeModules, dep)
    );
  }
  assert.ok(
    !existsSync(join(standaloneNodeModules, 'styled-components')),
    'Standalone button consumer unexpectedly has styled-components'
  );
  writeFileSync(
    join(standaloneButtonDir, 'package.json'),
    JSON.stringify(
      { name: 'react95-standalone-button-consumer', type: 'module' },
      null,
      2
    )
  );
  writeFileSync(
    join(standaloneButtonDir, 'src/button-check.mjs'),
    `import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ANCHOR_CLASS_NAME, Anchor } from 'react95/anchor';
import { BUTTON_CLASS_NAME, Button, StyledButton } from 'react95/button';
import { NUMBER_INPUT_CLASS_NAME, NumberInput } from 'react95/number-input';
import {
  WINDOW_CLASS_NAME,
  WINDOW_CONTENT_CLASS_NAME,
  WINDOW_HEADER_CLASS_NAME,
  WINDOW_RESIZE_HANDLE_CLASS_NAME,
  Window,
  WindowContent,
  WindowHeader
} from 'react95/window';

assert.equal(ANCHOR_CLASS_NAME, 'react95-anchor');
const anchorHtml = renderToStaticMarkup(
  React.createElement(
    Anchor,
    { href: 'https://example.com', underline: false },
    'Standalone link'
  )
);
assert.ok(
  anchorHtml.includes('class="react95-anchor"') &&
    anchorHtml.includes('data-underline="false"') &&
    anchorHtml.includes('href="https://example.com"') &&
    anchorHtml.includes('Standalone link'),
  anchorHtml
);
assert.equal(BUTTON_CLASS_NAME, 'react95-button');
assert.equal(StyledButton, Button);
const html = renderToStaticMarkup(
  React.createElement(Button, { active: true, variant: 'raised' }, 'Standalone')
);
assert.ok(
  html.includes('class="react95-button"') &&
    html.includes('data-active=""') &&
    html.includes('data-variant="raised"') &&
    html.includes('Standalone'),
  html
);
const CustomAnchor = React.forwardRef((props, ref) => {
  const { disabled: _1, type: _2, ...rest } = props;
  return React.createElement('a', { ...rest, ref });
});
const disabledLinkHtml = renderToStaticMarkup(
  React.createElement(
    Button,
    { as: 'a', disabled: true, href: '#disabled' },
    'Disabled link'
  )
);
assert.ok(
  /^<a\\b[^>]*>/.test(disabledLinkHtml) &&
    disabledLinkHtml.includes('aria-disabled="true"') &&
    disabledLinkHtml.includes('data-disabled=""') &&
    !/^<a\\b[^>]*\\shref(?:=|\\s|>)/.test(disabledLinkHtml) &&
    !/^<a\\b[^>]*\\sdisabled(?:=|\\s|>)/.test(disabledLinkHtml) &&
    !disabledLinkHtml.includes('type="button"'),
  disabledLinkHtml
);
const disabledCustomLinkHtml = renderToStaticMarkup(
  React.createElement(
    Button,
    { as: CustomAnchor, disabled: true, href: '#disabled-custom' },
    'Disabled custom link'
  )
);
assert.ok(
  /^<a\\b[^>]*>/.test(disabledCustomLinkHtml) &&
    disabledCustomLinkHtml.includes('aria-disabled="true"') &&
    disabledCustomLinkHtml.includes('data-disabled=""') &&
    !/^<a\\b[^>]*\\shref(?:=|\\s|>)/.test(disabledCustomLinkHtml) &&
    !/^<a\\b[^>]*\\sdisabled(?:=|\\s|>)/.test(disabledCustomLinkHtml),
  disabledCustomLinkHtml
);
const enabledCustomLinkHtml = renderToStaticMarkup(
  React.createElement(
    Button,
    { as: CustomAnchor, href: '#enabled-custom' },
    'Enabled custom link'
  )
);
assert.ok(
  enabledCustomLinkHtml.includes('href="#enabled-custom"') &&
    !enabledCustomLinkHtml.includes('aria-disabled="true"'),
  enabledCustomLinkHtml
);
assert.equal(NUMBER_INPUT_CLASS_NAME, 'react95-number-input');
const numberInputHtml = renderToStaticMarkup(
  React.createElement(NumberInput, {
    'aria-label': 'Quantity',
    defaultValue: 3,
    id: 'standalone-qty',
    min: 0,
    max: 6,
    step: 1.5,
    variant: 'flat',
    width: 130
  })
);
assert.ok(
  numberInputHtml.includes('class="react95-number-input"') &&
    numberInputHtml.includes('data-variant="flat"') &&
    numberInputHtml.includes('value="3"') &&
    numberInputHtml.includes('min="0"') &&
    numberInputHtml.includes('max="6"') &&
    numberInputHtml.includes('step="1.5"') &&
    numberInputHtml.includes('aria-label="Increment"') &&
    numberInputHtml.includes('aria-label="Decrement"') &&
    /<input[^>]*aria-label="Quantity"[^>]*id="standalone-qty"|<input[^>]*id="standalone-qty"[^>]*aria-label="Quantity"/.test(
      numberInputHtml
    ) &&
    !numberInputHtml.includes('<style'),
  numberInputHtml
);

assert.equal(WINDOW_CLASS_NAME, 'react95-window');
assert.equal(WINDOW_HEADER_CLASS_NAME, 'react95-window-header');
assert.equal(WINDOW_CONTENT_CLASS_NAME, 'react95-window-content');
assert.equal(WINDOW_RESIZE_HANDLE_CLASS_NAME, 'react95-window-resize-handle');
const windowHtml = renderToStaticMarkup(
  React.createElement(
    Window,
    { resizable: true, shadow: false },
    React.createElement(WindowHeader, { active: false }, 'store.exe'),
    React.createElement(WindowContent, null, 'Body')
  )
);
assert.ok(
  windowHtml.includes('class="react95-window"') &&
    windowHtml.includes('data-shadow="false"') &&
    windowHtml.includes('class="react95-window-header"') &&
    windowHtml.includes('data-active="false"') &&
    windowHtml.includes('class="react95-window-content"') &&
    windowHtml.includes('class="react95-window-resize-handle"') &&
    !windowHtml.includes('<style'),
  windowHtml
);
`
  );
  execFileSync(process.execPath, ['src/button-check.mjs'], {
    cwd: standaloneButtonDir,
    stdio: 'inherit'
  });
  writeFileSync(
    join(standaloneButtonDir, 'src/groupbox-check.mjs'),
    `import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox
} from 'react95/groupbox';

assert.equal(GROUP_BOX_CLASS_NAME, 'react95-groupbox');
assert.equal(GROUP_BOX_LEGEND_CLASS_NAME, 'react95-groupbox-legend');
const html = renderToStaticMarkup(
  React.createElement(
    GroupBox,
    { label: 'Standalone Box', variant: 'flat', 'aria-disabled': 'true' },
    'Body'
  )
);
assert.ok(
  html.includes('class="react95-groupbox"') &&
    html.includes('class="react95-groupbox-legend"') &&
    html.includes('data-variant="flat"') &&
    html.includes('aria-disabled="true"') &&
    !/<fieldset\\b[^>]*\\sdisabled(?:="")?[\\s>]/.test(html) &&
    html.includes('Standalone Box') &&
    html.includes('Body'),
  html
);
const disabledHtml = renderToStaticMarkup(
  React.createElement(GroupBox, { label: 'Disabled Box', disabled: true }, 'Body')
);
assert.ok(
  /<fieldset\\b[^>]*\\sdisabled(?:="")?[\\s>]/.test(disabledHtml) &&
    disabledHtml.includes('aria-disabled="true"') &&
    disabledHtml.includes('data-disabled=""'),
  disabledHtml
);
const disabledDivHtml = renderToStaticMarkup(
  React.createElement(
    GroupBox,
    { as: 'div', label: 'Div Box', disabled: true },
    'Body'
  )
);
assert.ok(
  !/<div\\b[^>]*\\sdisabled(?:="")?[\\s>]/.test(disabledDivHtml) &&
    disabledDivHtml.includes('aria-disabled="true"') &&
    disabledDivHtml.includes('data-disabled=""'),
  disabledDivHtml
);
`
  );
  execFileSync(process.execPath, ['src/groupbox-check.mjs'], {
    cwd: standaloneButtonDir,
    stdio: 'inherit'
  });
  writeFileSync(
    join(standaloneButtonDir, 'src/scrollview-check.mjs'),
    `import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SCROLL_VIEW_CLASS_NAME,
  SCROLL_VIEW_CONTENT_CLASS_NAME,
  ScrollView
} from 'react95/scrollview';

assert.equal(SCROLL_VIEW_CLASS_NAME, 'react95-scrollview');
assert.equal(SCROLL_VIEW_CONTENT_CLASS_NAME, 'react95-scrollview-content');
const html = renderToStaticMarkup(
  React.createElement(ScrollView, { shadow: false }, 'Standalone Scroll')
);
assert.ok(
  html.includes('class="react95-scrollview"') &&
    html.includes('class="react95-scrollview-content"') &&
    html.includes('data-shadow="false"') &&
    html.includes('Standalone Scroll'),
  html
);
`
  );
  execFileSync(process.execPath, ['src/scrollview-check.mjs'], {
    cwd: standaloneButtonDir,
    stdio: 'inherit'
  });

  // Fresh default npm install in a CSS-only consumer (no React, react-dom, or styled-components)
  const cssOnlyDir = join(workDir, 'consumer-css-only');
  mkdirSync(join(cssOnlyDir, 'src'), { recursive: true });
  writeFileSync(
    join(cssOnlyDir, 'package.json'),
    JSON.stringify(
      { name: 'react95-css-only-consumer', private: true, type: 'module' },
      null,
      2
    )
  );
  runPackageManager(
    'npm',
    ['install', '--no-audit', '--no-fund', join(workDir, tgzFile)],
    { cwd: cssOnlyDir, stdio: 'inherit' }
  );
  const cssOnlyNodeModules = join(cssOnlyDir, 'node_modules');
  for (const forbidden of ['react', 'react-dom', 'styled-components']) {
    assert.ok(
      !existsSync(join(cssOnlyNodeModules, forbidden)),
      `Default npm install unexpectedly pulled in ${forbidden}`
    );
  }
  const installedTopLevel = readdirSync(cssOnlyNodeModules).filter(
    entry => !entry.startsWith('.')
  );
  assert.deepEqual(
    installedTopLevel,
    ['react95'],
    `Unexpected packages installed for CSS-only consumer: ${installedTopLevel.join(', ')}`
  );
  writeFileSync(
    join(cssOnlyDir, 'src/css-only-check.mjs'),
    `import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { handleTabKeyDown } from 'react95/tabs/keyboard';
import themes from 'react95/themes';
import { themeToCss, themesToCss } from 'react95/themes/css';

assert.equal(typeof handleTabKeyDown, 'function');
const names = Object.keys(themes);
assert.equal(names.length, 59);
for (const name of names) {
  const expected = themeToCss(themes[name]);
  for (const spec of [
    \`react95/themes/\${name}.css\`,
    \`react95/dist/themes/\${name}.css\`
  ]) {
    const filePath = fileURLToPath(import.meta.resolve(spec));
    assert.ok(existsSync(filePath), spec);
    assert.equal(readFileSync(filePath, 'utf8'), expected, spec);
  }
}
const expectedAll = themesToCss(themes);
for (const spec of ['react95/themes/all.css', 'react95/dist/themes/all.css']) {
  const filePath = fileURLToPath(import.meta.resolve(spec));
  assert.ok(existsSync(filePath), spec);
  assert.equal(readFileSync(filePath, 'utf8'), expectedAll, spec);
}
const resetCss = readFileSync(
  fileURLToPath(import.meta.resolve('react95/reset.css')),
  'utf8'
);
assert.ok(
  resetCss.includes('border-collapse: collapse;') &&
    resetCss.includes('-moz-appearance: textfield;'),
  'react95/reset.css missing expected reset rules'
);
assert.equal(
  readFileSync(fileURLToPath(import.meta.resolve('react95/dist/reset.css')), 'utf8'),
  resetCss,
  'react95/dist/reset.css does not match react95/reset.css'
);
`
  );
  execFileSync(process.execPath, ['src/css-only-check.mjs'], {
    cwd: cssOnlyDir,
    stdio: 'inherit'
  });
  writeFileSync(
    join(cssOnlyDir, 'index.html'),
    '<!doctype html><html><body><script type="module" src="/src/main.js"></script></body></html>'
  );
  writeFileSync(
    join(cssOnlyDir, 'src/main.js'),
    "import 'react95/anchor.css';\nimport 'react95/number-input.css';\nimport 'react95/scrollview.css';\nimport 'react95/tabs.css';\nimport 'react95/window.css';\nimport 'react95/themes/original.css';\nimport 'react95/dist/themes/all.css';\n"
  );
  execNodeCli(viteBin, ['build', '--outDir', 'dist-client'], {
    cwd: cssOnlyDir,
    stdio: 'inherit'
  });
  const cssOnlyAssetsDir = join(cssOnlyDir, 'dist-client', 'assets');
  const cssOnlyBundled = readdirSync(cssOnlyAssetsDir)
    .filter(file => file.endsWith('.css'))
    .map(file => readFileSync(join(cssOnlyAssetsDir, file), 'utf8'))
    .join('\n');
  assert.ok(
    cssOnlyBundled.includes('--react95-material') &&
      cssOnlyBundled.includes('data-react95-theme'),
    'CSS-only Vite client build missing expected --react95-* tokens'
  );

  assert.ok(
    cssOnlyBundled.includes('.react95-anchor'),
    'Vite dropped Anchor CSS'
  );
  assert.ok(
    cssOnlyBundled.includes('.react95-scrollview') &&
      cssOnlyBundled.includes('.react95-scrollview-content'),
    'Vite dropped ScrollView CSS'
  );
  assert.ok(
    cssOnlyBundled.includes('.react95-tab-body') &&
      cssOnlyBundled.includes('.react95-tab[hidden]') &&
      cssOnlyBundled.includes('.react95-tab-body[hidden]'),
    'Vite dropped Tabs CSS'
  );
  assert.ok(
    cssOnlyBundled.includes('.react95-number-input__field'),
    'Vite dropped NumberInput CSS'
  );
  assert.ok(
    cssOnlyBundled.includes('.react95-window') &&
      cssOnlyBundled.includes('.react95-window-header') &&
      cssOnlyBundled.includes('.react95-window-content'),
    'Vite dropped Window CSS'
  );
  const globalResetTableRule =
    /(?:^|[}\s])table\{border-collapse:collapse;border-spacing:0\}/;
  const globalResetQuotesRule = /(?:^|[}\s])blockquote,q\{quotes:none\}/;
  assert.ok(
    !globalResetTableRule.test(cssOnlyBundled) &&
      !globalResetQuotesRule.test(cssOnlyBundled),
    'Reset CSS should remain opt-in when react95/reset.css is not imported'
  );

  writeFileSync(
    join(cssOnlyDir, 'src/main.js'),
    "import 'react95/reset.css';\nimport 'react95/number-input.css';\nimport 'react95/tabs.css';\nimport 'react95/window.css';\nimport 'react95/themes/original.css';\n"
  );
  execNodeCli(viteBin, ['build', '--outDir', 'dist-client-with-reset'], {
    cwd: cssOnlyDir,
    stdio: 'inherit'
  });
  const cssOnlyResetAssetsDir = join(
    cssOnlyDir,
    'dist-client-with-reset',
    'assets'
  );
  const cssOnlyBundledWithReset = readdirSync(cssOnlyResetAssetsDir)
    .filter(file => file.endsWith('.css'))
    .map(file => readFileSync(join(cssOnlyResetAssetsDir, file), 'utf8'))
    .join('\n');
  assert.ok(
    globalResetTableRule.test(cssOnlyBundledWithReset) &&
      globalResetQuotesRule.test(cssOnlyBundledWithReset) &&
      cssOnlyBundledWithReset.includes('.react95-tab-body') &&
      cssOnlyBundledWithReset.includes('.react95-window-header'),
    'Vite dropped opt-in react95/reset.css, Tabs CSS, or Window CSS'
  );

  // The Tabs entry needs React but not styled-components.
  linkDirectory(
    join(rootDir, 'node_modules', 'react'),
    join(cssOnlyNodeModules, 'react')
  );
  execFileSync(
    process.execPath,
    ['--input-type=module', '-e', "import 'react95/tabs'"],
    {
      cwd: cssOnlyDir,
      stdio: 'inherit'
    }
  );

  // TypeScript 7.1 checks (nodenext + bundler, including react95/dist/types and CSS helpers)
  writeFileSync(
    join(consumerDir, 'src/types-check.tsx'),
    `import React from 'react';
import { ThemeProvider } from 'styled-components';
import {
  ANCHOR_CLASS_NAME,
  Anchor,
  type AnchorProps,
  BUTTON_CLASS_NAME,
  Button,
  type ButtonProps,
  Cutout,
  Fieldset,
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox,
  type GroupBoxProps,
  NUMBER_INPUT_CLASS_NAME,
  NumberInput,
  type NumberInputProps,
  SCROLL_VIEW_CLASS_NAME,
  SCROLL_VIEW_CONTENT_CLASS_NAME,
  ScrollView,
  type ScrollViewProps,
  StyledButton,
  StyledScrollView,
  styleReset,
  THEME_ATTRIBUTE,
  THEME_COLOR_KEYS,
  THEME_CSS_VAR_PREFIX,
  type ThemeColorKey,
  type ThemeCssVarName,
  type ThemeToCssOptions,
  type ThemesToCssOptions,
  Window,
  WINDOW_CLASS_NAME,
  WINDOW_CONTENT_CLASS_NAME,
  WINDOW_HEADER_CLASS_NAME,
  WINDOW_RESIZE_HANDLE_CLASS_NAME,
  WindowContent,
  WindowHeader,
  type WindowContentProps,
  type WindowHeaderProps,
  type WindowProps,
  cssVarTheme,
  themeCssVars,
  themeToCss,
  themeToCssVariables,
  themeTokenToCssVar,
  themesToCss
} from 'react95';
import {
  ANCHOR_CLASS_NAME as standaloneAnchorClassName,
  Anchor as StandaloneAnchor,
  type AnchorProps as StandaloneAnchorProps
} from 'react95/anchor';
import {
  NUMBER_INPUT_CLASS_NAME as standaloneNumberInputClassName,
  NumberInput as StandaloneNumberInput,
  type NumberInputProps as StandaloneNumberInputProps
} from 'react95/number-input';
import { Tab, TabBody, Tabs } from 'react95/tabs';
import {
  BUTTON_CLASS_NAME as standaloneButtonClassName,
  Button as StandaloneButton,
  type ButtonProps as StandaloneButtonProps,
  StyledButton as StandaloneStyledButton
} from 'react95/button';
import {
  WINDOW_CLASS_NAME as standaloneWindowClassName,
  WINDOW_CONTENT_CLASS_NAME as standaloneWindowContentClassName,
  WINDOW_HEADER_CLASS_NAME as standaloneWindowHeaderClassName,
  WINDOW_RESIZE_HANDLE_CLASS_NAME as standaloneWindowResizeHandleClassName,
  Window as StandaloneWindow,
  WindowContent as StandaloneWindowContent,
  WindowHeader as StandaloneWindowHeader,
  type WindowContentProps as StandaloneWindowContentProps,
  type WindowHeaderProps as StandaloneWindowHeaderProps,
  type WindowProps as StandaloneWindowProps
} from 'react95/window';
import {
  GROUP_BOX_CLASS_NAME as standaloneGroupBoxClassName,
  GROUP_BOX_LEGEND_CLASS_NAME as standaloneGroupBoxLegendClassName,
  GroupBox as StandaloneGroupBox,
  type GroupBoxProps as StandaloneGroupBoxProps
} from 'react95/groupbox';
import {
  SCROLL_VIEW_CLASS_NAME as standaloneScrollViewClassName,
  SCROLL_VIEW_CONTENT_CLASS_NAME as standaloneScrollViewContentClassName,
  ScrollView as StandaloneScrollView,
  type ScrollViewProps as StandaloneScrollViewProps
} from 'react95/scrollview';
import type { Color, Theme } from 'react95/types';
import type { Theme as DistTheme, WindowsTheme } from 'react95/dist/types';
import themes from 'react95/themes';
import {
  type ThemeColorKey as SubpathThemeColorKey,
  type ThemeCssVarName as SubpathThemeCssVarName,
  type ThemeToCssOptions as SubpathThemeToCssOptions,
  cssVarTheme as subpathCssVarTheme,
  themeToCss as subpathThemeToCss
} from 'react95/themes/css';
import {
  type ThemesToCssOptions as DistThemesToCssOptions,
  themesToCss as distThemesToCss
} from 'react95/dist/themes/css';
import original from 'react95/themes/original';
import originalDist from 'react95/dist/themes/original';

const tabs = <Tabs value={1}><Tab value={1}>Settings</Tab></Tabs>;
const panel = <TabBody>Settings</TabBody>;
void [tabs, panel];
const color: Color = original.material;
const t1: Theme = themes.original;
const t2: DistTheme = originalDist;
const t3: Theme = cssVarTheme;
const t4: Theme = subpathCssVarTheme;
const key: ThemeColorKey = THEME_COLOR_KEYS[0] ?? 'material';
const subKey: SubpathThemeColorKey = key;
const varName: ThemeCssVarName<'material'> = themeCssVars.material;
const subVarName: SubpathThemeCssVarName<'material'> =
  themeTokenToCssVar('material');
const cssOpts: ThemeToCssOptions = { includeRoot: true };
const subCssOpts: SubpathThemeToCssOptions = cssOpts;
const allCssOpts: ThemesToCssOptions = { defaultTheme: 'original' };
const distAllCssOpts: DistThemesToCssOptions = allCssOpts;
const cssText: string =
  styleReset +
  themeToCss(t1, cssOpts) +
  subpathThemeToCss(t2, subCssOpts) +
  themesToCss(themes, allCssOpts) +
  distThemesToCss(themes, distAllCssOpts) +
  THEME_ATTRIBUTE +
  THEME_CSS_VAR_PREFIX +
  varName +
  subVarName +
  subKey +
  themeToCssVariables(t1)[varName];
const anchorProps: AnchorProps = { underline: false };
const standaloneAnchorProps: StandaloneAnchorProps = { underline: true };
const anchorClass: string = ANCHOR_CLASS_NAME + standaloneAnchorClassName;
const props: ButtonProps = { primary: true };
const standaloneProps: StandaloneButtonProps = { primary: true };
const numberInputProps: NumberInputProps = { defaultValue: 3, width: 130 };
const standaloneNumberInputProps: StandaloneNumberInputProps = {
  defaultValue: 3,
  variant: 'flat'
};
const numberInputClass: string =
  NUMBER_INPUT_CLASS_NAME + standaloneNumberInputClassName;
const windowProps: WindowProps = { resizable: true, shadow: false };
const standaloneWindowProps: StandaloneWindowProps = { resizable: true };
const windowHeaderProps: WindowHeaderProps = { active: false };
const standaloneWindowHeaderProps: StandaloneWindowHeaderProps = {
  active: true
};
const windowContentProps: WindowContentProps = {};
const standaloneWindowContentProps: StandaloneWindowContentProps = {};
const windowClasses: string =
  WINDOW_CLASS_NAME +
  WINDOW_HEADER_CLASS_NAME +
  WINDOW_CONTENT_CLASS_NAME +
  WINDOW_RESIZE_HANDLE_CLASS_NAME +
  standaloneWindowClassName +
  standaloneWindowHeaderClassName +
  standaloneWindowContentClassName +
  standaloneWindowResizeHandleClassName;
const groupBoxProps: GroupBoxProps = { label: 'Box', variant: 'flat' };
const standaloneGroupBoxProps: StandaloneGroupBoxProps = {
  label: 'Standalone Box'
};
const scrollViewProps: ScrollViewProps = { shadow: false };
const standaloneScrollViewProps: StandaloneScrollViewProps = { shadow: true };
const buttonClass: string =
  BUTTON_CLASS_NAME +
  standaloneButtonClassName +
  GROUP_BOX_CLASS_NAME +
  GROUP_BOX_LEGEND_CLASS_NAME +
  standaloneGroupBoxClassName +
  standaloneGroupBoxLegendClassName +
  SCROLL_VIEW_CLASS_NAME +
  SCROLL_VIEW_CONTENT_CLASS_NAME +
  standaloneScrollViewClassName +
  standaloneScrollViewContentClassName;
type _W = WindowsTheme;

const CustomAnchor = React.forwardRef<
  HTMLAnchorElement,
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    disabled?: boolean;
    type?: string;
  }
>(({ disabled: _1, type: _2, ...rest }, ref) => <a ref={ref} {...rest} />);
const anchorRef = React.createRef<HTMLAnchorElement>();
const divRef = React.createRef<HTMLDivElement>();
const unparameterizedRootButtonProps: ButtonProps = {
  as: 'div',
  disabled: true
};
const unparameterizedStandaloneButtonProps: StandaloneButtonProps = {
  as: 'div',
  disabled: true
};
const explicitRootAnchorButtonProps: ButtonProps<'a'> = {
  as: 'a',
  disabled: true,
  href: '#explicit-root',
  ref: anchorRef
};
const explicitStandaloneAnchorButtonProps: StandaloneButtonProps<'a'> = {
  as: 'a',
  disabled: true,
  href: '#explicit-standalone',
  ref: anchorRef
};

export function App() {
  return (
    <ThemeProvider theme={t1 || t2 || t3 || t4}>
      <Window
        {...windowProps}
        data-anchor-class={anchorClass}
        data-button-class={buttonClass}
        data-number-input-class={numberInputClass}
        data-window-classes={windowClasses}
        data-color={color}
        data-css-len={cssText.length}
      >
        <WindowHeader {...windowHeaderProps}>Title</WindowHeader>
        <WindowContent {...windowContentProps}>
          <Anchor href='#' {...anchorProps}>
            Link
          </Anchor>
          <StandaloneAnchor href='#' {...standaloneAnchorProps}>
            Standalone Link
          </StandaloneAnchor>
          <NumberInput {...numberInputProps} />
          <StandaloneNumberInput {...standaloneNumberInputProps} />
          <Button {...props}>OK</Button>
          <Button {...unparameterizedRootButtonProps}>Root Props Div</Button>
          <Button {...explicitRootAnchorButtonProps}>Root Explicit Anchor</Button>
          <Button as='a' href='#root' ref={anchorRef} disabled>
            Root Anchor
          </Button>
          <Button as='div' ref={divRef} disabled>
            Root Div
          </Button>
          <Button as={CustomAnchor} href='#root-custom' ref={anchorRef} disabled>
            Root Custom Anchor
          </Button>
          <StyledButton {...props}>Styled</StyledButton>
          <StandaloneButton {...standaloneProps}>Standalone</StandaloneButton>
          <StandaloneButton {...unparameterizedStandaloneButtonProps}>
            Standalone Props Div
          </StandaloneButton>
          <StandaloneButton {...explicitStandaloneAnchorButtonProps}>
            Standalone Explicit Anchor
          </StandaloneButton>
          <StandaloneButton as='a' href='#standalone' ref={anchorRef} disabled>
            Standalone Anchor
          </StandaloneButton>
          <StandaloneButton as='div' ref={divRef} disabled>
            Standalone Div
          </StandaloneButton>
          <StandaloneButton
            as={CustomAnchor}
            href='#standalone-custom'
            ref={anchorRef}
            disabled
          >
            Standalone Custom Anchor
          </StandaloneButton>
          <StandaloneStyledButton {...standaloneProps}>
            Standalone Styled
          </StandaloneStyledButton>
          <StandaloneWindow {...standaloneWindowProps}>
            <StandaloneWindowHeader {...standaloneWindowHeaderProps}>
              Standalone
            </StandaloneWindowHeader>
            <StandaloneWindowContent {...standaloneWindowContentProps}>
              Body
            </StandaloneWindowContent>
          </StandaloneWindow>
          <GroupBox {...groupBoxProps}>Root Box</GroupBox>
          <Fieldset label='Legacy'>Legacy Box</Fieldset>
          <StandaloneGroupBox {...standaloneGroupBoxProps}>
            Standalone Box
          </StandaloneGroupBox>
          <ScrollView {...scrollViewProps}>Root Scroll</ScrollView>
          <StyledScrollView shadow>Root Frame</StyledScrollView>
          <Cutout>Legacy Cutout</Cutout>
          <StandaloneScrollView {...standaloneScrollViewProps}>
            Standalone Scroll
          </StandaloneScrollView>
        </WindowContent>
      </Window>
    </ThemeProvider>
  );
}
`
  );

  const tscBin = resolvePackageBin('typescript', 'tsc');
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
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true
        },
        include: ['src/types-check.tsx']
      })
    );
    execNodeCli(tscBin, ['-p', cfg], { cwd: consumerDir, stdio: 'inherit' });
  }

  console.log('verify-package: all checks passed');
} finally {
  removeDir(workDir);
}
