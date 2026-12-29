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

import { checkContract } from './kit95-contract.mjs';
import {
  execNodeCli,
  extractTarGz,
  linkDirectory,
  removeDir,
  resolvePackageBin,
  runPackageManager
} from './portable.mjs';
import {
  STANDALONE_CONTROLS,
  buildPackageExports,
  collectStaticExportTargets,
  getControlCssExports,
  validateStandaloneControls
} from './standalone-controls.ts';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const kitDir = resolve(rootDir, 'packages/kit95');
const distDir = resolve(kitDir, 'dist');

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

function toIdentifierSuffix(slug) {
  return slug.replace(/[^a-zA-Z0-9]/g, '_');
}

function buildStandaloneRuntimeChecksSource(controls) {
  const imports = [];
  const assertions = [];

  for (const control of controls) {
    const suffix = toIdentifierSuffix(control.slug);
    const ns = `standalone_${suffix}`;
    imports.push(`import * as ${ns} from 'kit95/${control.slug}';`);

    for (const component of control.components) {
      assertions.push(
        `assert.ok(${ns}.${component}, 'Missing ${component} in kit95/${control.slug}');`
      );
    }
    for (const [constName, expectedValue] of Object.entries(
      control.classNames ?? {}
    )) {
      assertions.push(
        `assert.equal(${ns}.${constName}, ${JSON.stringify(expectedValue)});`
      );
      assertions.push(
        `assert.equal(kit95.${constName}, ${JSON.stringify(expectedValue)});`
      );
    }
    for (const [alias, target] of control.aliases ?? []) {
      assertions.push(`assert.equal(${ns}.${alias}, ${ns}.${target});`);
      assertions.push(`assert.equal(kit95.${alias}, kit95.${target});`);
    }
    for (const component of control.components) {
      assertions.push(`assert.equal(kit95.${component}, ${ns}.${component});`);
    }
  }

  return {
    imports: imports.join('\n'),
    assertions: assertions.join('\n')
  };
}

function buildStandaloneConsumerScript(controls) {
  const imports = ["import * as react from 'kit95/react';"];
  const checks = [];

  for (const control of controls) {
    const suffix = toIdentifierSuffix(control.slug);
    const ns = `standalone_${suffix}`;
    imports.push(`import * as ${ns} from 'kit95/${control.slug}';`);

    imports.push(`import * as ${ns}_react from 'kit95/${control.slug}/react';`);
    checks.push(`assert.equal(${ns}_react, ${ns});`);
    for (const name of control.components) {
      checks.push(`assert.equal(react.${name}, ${ns}.${name});`);
    }

    for (const [constName, expectedValue] of Object.entries(
      control.classNames ?? {}
    )) {
      checks.push(
        `assert.equal(${ns}.${constName}, ${JSON.stringify(expectedValue)});`
      );
    }
    for (const [alias, target] of control.aliases ?? []) {
      checks.push(`assert.equal(${ns}.${alias}, ${ns}.${target});`);
    }
    assert.ok(control.smokeCheck, 'Missing render check for ' + control.slug);
    const { component, props, children, expectedHtml } = control.smokeCheck;
    const htmlVar = `html_${suffix}`;
    checks.push(
      `const ${htmlVar} = renderToStaticMarkup(React.createElement(${ns}.${component}, ${JSON.stringify(props ?? null)}, ${children !== undefined ? JSON.stringify(children) : 'undefined'}));`
    );
    checks.push(
      `assert.ok(!${htmlVar}.includes('<style'), 'Standalone kit95/${control.slug} unexpectedly emitted <style>');`
    );
    checks.push(
      `assertClass(${htmlVar}, '${control.cssMarkers[0].slice(1)}');`
    );
    for (const snippet of expectedHtml) {
      checks.push(
        `assert.ok(${htmlVar}.includes(${JSON.stringify(snippet)}), \`kit95/${control.slug} missing ${snippet}: \${${htmlVar}}\`);`
      );
    }
  }

  return `import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
${imports.join('\n')}

function assertClass(html, name) {
  const classes = Array.from(html.matchAll(/ class="([^"]+)"/g), match => match[1]);
  assert.ok(classes.some(value => value.split(/\\s+/).includes(name)), 'Missing .' + name);
}

${checks.join('\n')}

const standaloneNumberInputHtml = renderToStaticMarkup(
  React.createElement(standalone_number_input.NumberInput, {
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
  standaloneNumberInputHtml.includes('class="kit95-number-input"') &&
    standaloneNumberInputHtml.includes('data-variant="flat"') &&
    standaloneNumberInputHtml.includes('value="3"') &&
    standaloneNumberInputHtml.includes('min="0"') &&
    standaloneNumberInputHtml.includes('max="6"') &&
    standaloneNumberInputHtml.includes('step="1.5"') &&
    standaloneNumberInputHtml.includes('aria-label="Increment"') &&
    standaloneNumberInputHtml.includes('aria-label="Decrement"') &&
    /<input[^>]*aria-label="Quantity"[^>]*id="standalone-qty"|<input[^>]*id="standalone-qty"[^>]*aria-label="Quantity"/.test(
      standaloneNumberInputHtml
    ) &&
    !standaloneNumberInputHtml.includes('<style'),
  standaloneNumberInputHtml
);

const standaloneGroupBoxAriaOnlyHtml = renderToStaticMarkup(
  React.createElement(
    standalone_groupbox.GroupBox,
    { label: 'Standalone Box', variant: 'flat', 'aria-disabled': 'true' },
    'Body'
  )
);
assert.ok(
  standaloneGroupBoxAriaOnlyHtml.includes('class="kit95-groupbox"') &&
    standaloneGroupBoxAriaOnlyHtml.includes('class="kit95-groupbox-legend"') &&
    standaloneGroupBoxAriaOnlyHtml.includes('data-variant="flat"') &&
    standaloneGroupBoxAriaOnlyHtml.includes('aria-disabled="true"') &&
    !/<fieldset\\b[^>]*\\sdisabled(?:="")?[\\s>]/.test(
      standaloneGroupBoxAriaOnlyHtml
    ) &&
    standaloneGroupBoxAriaOnlyHtml.includes('Standalone Box') &&
    standaloneGroupBoxAriaOnlyHtml.includes('Body'),
  standaloneGroupBoxAriaOnlyHtml
);
const standaloneGroupBoxDisabledHtml = renderToStaticMarkup(
  React.createElement(
    standalone_groupbox.GroupBox,
    { label: 'Disabled Box', disabled: true },
    'Body'
  )
);
assert.ok(
  /<fieldset\\b[^>]*\\sdisabled(?:="")?[\\s>]/.test(
    standaloneGroupBoxDisabledHtml
  ) &&
    standaloneGroupBoxDisabledHtml.includes('aria-disabled="true"') &&
    standaloneGroupBoxDisabledHtml.includes('data-disabled=""'),
  standaloneGroupBoxDisabledHtml
);
const standaloneGroupBoxDisabledDivHtml = renderToStaticMarkup(
  React.createElement(
    standalone_groupbox.GroupBox,
    { as: 'div', label: 'Div Box', disabled: true },
    'Body'
  )
);
assert.ok(
  !/<div\\b[^>]*\\sdisabled(?:="")?[\\s>]/.test(
    standaloneGroupBoxDisabledDivHtml
  ) &&
    standaloneGroupBoxDisabledDivHtml.includes('aria-disabled="true"') &&
    standaloneGroupBoxDisabledDivHtml.includes('data-disabled=""'),
  standaloneGroupBoxDisabledDivHtml
);

const standaloneTabsTree = renderToStaticMarkup(
  React.createElement(
    standalone_tabs.Tabs,
    { value: 1 },
    React.createElement(standalone_tabs.Tab, { value: 1 }, 'Settings')
  )
);
assert.ok(standaloneTabsTree.includes('aria-selected="true"'));
assert.ok(!standaloneTabsTree.includes('<style'));

const standaloneWindowTree = renderToStaticMarkup(
  React.createElement(
    standalone_window.Window,
    { resizable: true, shadow: false },
    React.createElement(standalone_window.WindowHeader, { active: false }, 'Standalone Window'),
    React.createElement(standalone_window.WindowContent, null, 'Window Body')
  )
);
assert.ok(
  standaloneWindowTree.includes('class="kit95-window"') &&
    standaloneWindowTree.includes('class="kit95-window-header"') &&
    standaloneWindowTree.includes('class="kit95-window-content"') &&
    standaloneWindowTree.includes('class="kit95-window-resize-handle"') &&
    standaloneWindowTree.includes('data-active="false"') &&
    standaloneWindowTree.includes('data-shadow="false"') &&
    !standaloneWindowTree.includes('<style'),
  standaloneWindowTree
);
`;
}

function buildStandaloneTypeChecksSource(controls) {
  const imports = [];
  const statements = [];

  for (const control of controls) {
    const suffix = toIdentifierSuffix(control.slug);
    const componentSpecifiers = control.components.map(
      name => `${name} as Standalone_${suffix}_${name}`
    );
    const classNameSpecifiers = Object.keys(control.classNames ?? {}).map(
      name => `${name} as standalone_${suffix}_${name}`
    );
    const typeSpecifiers = (control.propTypes ?? []).map(
      name => `type ${name} as Standalone_${suffix}_${name}`
    );
    imports.push(
      `import {\n  ${[...componentSpecifiers, ...classNameSpecifiers, ...typeSpecifiers].join(',\n  ')}\n} from 'kit95/${control.slug}';`
    );

    for (const constName of Object.keys(control.classNames ?? {})) {
      statements.push(
        `const _class_${suffix}_${constName}: string = standalone_${suffix}_${constName};`
      );
      statements.push(`void _class_${suffix}_${constName};`);
    }
    for (const component of control.components) {
      statements.push(`void Standalone_${suffix}_${component};`);
    }
    for (const propType of control.propTypes ?? []) {
      statements.push(
        `type _Prop_${suffix}_${propType} = Standalone_${suffix}_${propType};`
      );
    }
    for (const extra of control.extraEntries ?? []) {
      const extraSubpath = extra.exportPath.replace(/^\.\//, '');
      const extraSuffix = toIdentifierSuffix(extraSubpath);
      if (extra.namedExports && extra.namedExports.length > 0) {
        imports.push(
          `import { ${extra.namedExports.map(name => `${name} as extra_${extraSuffix}_${name}`).join(', ')} } from 'kit95/${extraSubpath}';`
        );
        for (const name of extra.namedExports) {
          statements.push(`void extra_${extraSuffix}_${name};`);
        }
      }
    }
  }

  return {
    imports: imports.join('\n'),
    statements: statements.join('\n')
  };
}

validateStandaloneControls();

const controlsCss = readFileSync(join(distDir, 'controls.css'), 'utf8');
assert.ok(
  !controlsCss.includes('@import'),
  'The full stylesheet must not trigger more requests'
);
for (const control of STANDALONE_CONTROLS) {
  for (const marker of control.cssMarkers) {
    assert.ok(
      controlsCss.includes(marker),
      'Missing ' + marker + ' in kit95/controls.css'
    );
  }
}

const defaultButton = readFileSync(join(distDir, 'Button/Default.css'), 'utf8');
const fullButton = readFileSync(join(distDir, 'Button/Button.css'), 'utf8');
for (const sheet of [defaultButton, fullButton]) {
  assert.ok(!sheet.includes('@import'));
  assert.ok(sheet.includes('--kit95-button-active-hatch'));
  assert.ok(sheet.includes('[data-primary]'));
}
assert.ok(defaultButton.length < fullButton.length);
assert.ok(fullButton.includes('.kit95-button[data-variant=flat]'));
assert.ok(!defaultButton.includes('.kit95-button[data-variant=flat]'));

const rootPackageJson = JSON.parse(
  readFileSync(join(kitDir, 'package.json'), 'utf8')
);
assert.deepEqual(
  rootPackageJson.exports,
  buildPackageExports(),
  'package.json exports are out of sync with scripts/standalone-controls.ts. Run "pnpm run sync:exports".'
);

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

const viteBin = resolvePackageBin('vite', 'vite');
const tscBin = resolvePackageBin('typescript', 'tsc');

// 3. Verify packed tarball in an isolated consumer with native Node ESM,
//    default Vite SSR (no ssr.noExternal override), and TypeScript 7.1
const workDir = mkdtempSync(
  join(realpathSync.native(tmpdir()), 'kit95 verify ')
);
const consumerDir = join(workDir, 'consumer');
const consumerNodeModules = join(consumerDir, 'node_modules');

try {
  mkdirSync(join(consumerDir, 'src'), { recursive: true });
  mkdirSync(consumerNodeModules, { recursive: true });

  const tgzOutput = runPackageManager(
    'pnpm',
    ['pack', '--pack-destination', workDir],
    { cwd: kitDir, encoding: 'utf8' }
  );
  const tgzFile = readdirSync(workDir).find(file => file.endsWith('.tgz'));
  assert.ok(
    tgzFile,
    `pnpm pack did not produce a tarball:\n${String(tgzOutput)}`
  );

  const pkgDir = join(consumerNodeModules, 'kit95');
  extractTarGz(join(workDir, tgzFile), pkgDir, { strip: 1 });

  // Verify every static export target in package.json exists in the packed tarball.
  const packedPackageJson = JSON.parse(
    readFileSync(join(pkgDir, 'package.json'), 'utf8')
  );
  assert.equal(packedPackageJson.name, 'kit95');
  checkContract(pkgDir);
  assert.ok(!JSON.stringify(packedPackageJson).includes('styled-components'));
  for (const file of walk(join(pkgDir, 'dist'))) {
    if (/\.(?:js|ts|css|map)$/.test(file)) {
      assert.ok(
        !readFileSync(file, 'utf8').includes('styled-components'),
        file
      );
    }
  }
  const staticExportTargets = collectStaticExportTargets(
    packedPackageJson.exports
  );
  assert.ok(
    staticExportTargets.length > 0,
    'No static export targets found in packed package.json'
  );
  for (const { subpath, condition, target } of staticExportTargets) {
    const normalizedRel = target.replace(/^\.\//, '');
    const targetPath = join(pkgDir, ...normalizedRel.split('/'));
    assert.ok(
      existsSync(targetPath),
      `Packed tarball missing target "${target}" for export "${subpath}" (${condition})`
    );
  }

  for (const dep of [
    'react',
    'react-dom',
    'solid-js',
    'svelte',
    'typescript',
    'vite',
    'vue'
  ]) {
    const srcDep = join(rootDir, 'node_modules', dep);
    if (existsSync(srcDep)) {
      linkDirectory(srcDep, join(consumerNodeModules, dep));
    }
  }
  const srcAngularDir = join(rootDir, 'node_modules', '@angular');
  if (existsSync(srcAngularDir)) {
    const consumerAngularDir = join(consumerNodeModules, '@angular');
    mkdirSync(consumerAngularDir, { recursive: true });
    for (const entry of readdirSync(srcAngularDir)) {
      linkDirectory(
        join(srcAngularDir, entry),
        join(consumerAngularDir, entry)
      );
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
    JSON.stringify({ name: 'kit95-verify-consumer', type: 'module' }, null, 2)
  );

  const standaloneRuntime =
    buildStandaloneRuntimeChecksSource(STANDALONE_CONTROLS);
  const standaloneCssAssetSpecifiers = STANDALONE_CONTROLS.flatMap(control =>
    Object.keys(getControlCssExports(control)).map(
      subpath => `kit95/${subpath.replace(/^\.\//, '')}`
    )
  );
  const runtimeAssets = [
    'kit95/reset.css',
    'kit95/dist/reset.css',
    'kit95/controls.css',
    'kit95/common.css',
    'kit95/dist/common.css',
    ...standaloneCssAssetSpecifiers,
    'kit95/fonts/ms_sans_serif.woff2',
    'kit95/dist/fonts/ms_sans_serif.woff2',
    'kit95/images/logo.png',
    'kit95/dist/images/logo.png'
  ];

  writeFileSync(
    join(consumerDir, 'src/runtime-check.mjs'),
    `import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as kit95 from 'kit95';
${standaloneRuntime.imports}
import themes from 'kit95/themes';
import {
  THEME_ATTRIBUTE,
  cssVarTheme,
  themeCssVars,
  themeToCss,
  themesToCss
} from 'kit95/themes/css';
import {
  themeToCss as distThemeToCss,
  themesToCss as distThemesToCss
} from 'kit95/dist/themes/css';
import original from 'kit95/themes/original';
import originalJs from 'kit95/themes/original.js';
import originalDist from 'kit95/dist/themes/original';
import originalDistJs from 'kit95/dist/themes/original.js';

const tabsTree = components => React.createElement(
  components.Tabs, { value: 1 },
  React.createElement(components.Tab, { value: 1 }, 'Settings')
);
const standaloneTabs = renderToStaticMarkup(tabsTree({ Tab: standalone_tabs.Tab, Tabs: standalone_tabs.Tabs }));
assert.equal(renderToStaticMarkup(tabsTree(kit95)), standaloneTabs);
assert.ok(standaloneTabs.includes('aria-selected="true"'));
assert.ok(!standaloneTabs.includes('<style'));
assert.ok(renderToStaticMarkup(React.createElement(standalone_tabs.TabBody)).includes('kit95-tab-body'));
const themeNames = Object.keys(themes);
assert.equal(themeNames.length, 59);
assert.equal(THEME_ATTRIBUTE, 'data-kit95-theme');
assert.equal(cssVarTheme.material, 'var(--kit95-material)');
assert.equal(themeCssVars.material, '--kit95-material');
assert.equal(themeToCss, distThemeToCss);
assert.equal(themesToCss, distThemesToCss);
assert.equal(kit95.themeToCss, themeToCss);
assert.equal(kit95.themesToCss, themesToCss);
assert.deepEqual(original, themes.original);
assert.deepEqual(originalJs, themes.original);
assert.deepEqual(originalDist, themes.original);
assert.deepEqual(originalDistJs, themes.original);

${standaloneRuntime.assertions}

for (const name of [
  'Bar', 'Cutout', 'Desktop', 'Divider', 'Fieldset', 'List', 'ListItem', 'NumberField',
  'Panel', 'Progress', 'TextField', 'Tree', 'createScrollbars', 'StyledListItem',
  'StyledMenuListItem', 'StyledScrollView', 'StyledColorInput'
]) {
  assert.ok(!(name in kit95), 'Found obsolete export ' + name);
}
assert.ok(kit95.DatePicker__UNSTABLE);
assert.equal(kit95.DatePicker__UNSTABLE, standalone_date_picker.DatePicker);

const h = React.createElement;
const table = renderToStaticMarkup(
  h(kit95.Table, null,
    h(kit95.TableHead, null, h(kit95.TableRow, null,
      h(kit95.TableHeadCell, { sort: 'asc', onSort() {} }, 'Name'))),
    h(kit95.TableBody, null, h(kit95.TableRow, null,
      h(kit95.TableDataCell, null, 'Notes'))))
);
assert.ok(table.includes('aria-sort="ascending"') && table.includes('type="button"'), table);
const tableCss = readFileSync(new URL(import.meta.resolve('kit95/table.css')), 'utf8').replace(/\\s+/g, ' ');
for (const rule of ['border-collapse: collapse', 'display: table-header-group', 'display: table-row-group',
  'display: table-row;', 'padding: 0 8px', 'outline-offset: -6px']) {
  assert.ok(tableCss.includes(rule), 'Missing packed table style ' + rule);
}

const rootNumberInputHtml = renderToStaticMarkup(
  h(kit95.NumberInput, {
    'aria-label': 'Quantity',
    defaultValue: 3,
    id: 'root-qty',
    min: 0,
    max: 6,
    step: 1.5,
    width: 130
  })
);
assert.ok(rootNumberInputHtml.includes('kit95-number-input'));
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

for (const asset of ${JSON.stringify(runtimeAssets, null, 2)}) {
  assert.ok(existsSync(fileURLToPath(import.meta.resolve(asset))), asset);
}

const expectedResetCss = \`\${kit95.styleReset.trim()}\\n\`;
for (const specifier of ['kit95/reset.css', 'kit95/dist/reset.css']) {
  const resolvedUrl = new URL(import.meta.resolve(specifier));
  const resolvedPath = fileURLToPath(resolvedUrl);
  assert.ok(resolvedUrl.pathname.endsWith('/dist/reset.css'), specifier);
  assert.equal(readFileSync(resolvedPath, 'utf8'), expectedResetCss, specifier);
}

const verifiedStylesheets = new Set();
for (const name of themeNames) {
  const expectedCss = themeToCss(themes[name]);
  for (const specifier of [
    \`kit95/themes/\${name}.css\`,
    \`kit95/dist/themes/\${name}.css\`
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
  'kit95/themes/all.css',
  'kit95/dist/themes/all.css'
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
    'div',
    { 'data-kit95-theme': 'original' },
    React.createElement(
      kit95.Window,
      null,
      React.createElement(kit95.WindowHeader, null, 'Title'),
      React.createElement(
        kit95.WindowContent,
        null,
        React.createElement(kit95.Anchor, { href: 'https://example.com' }, 'Link'),
        React.createElement(kit95.Button, null, 'Click'),
        React.createElement(kit95.Checkbox, { label: 'Check' }),
        React.createElement(kit95.GroupBox, { label: 'Box' }, 'Inside'),
        React.createElement(kit95.ScrollView, null, 'Scrolled'),
        React.createElement(kit95.Slider, { defaultValue: 50 })
      )
    )
  )
);
assert.ok(
  html.includes('Title') &&
    html.includes('Link') &&
    html.includes('Click') &&
    html.includes('kit95-window') &&
    html.includes('kit95-window-header') &&
    html.includes('kit95-window-content') &&
    !html.includes('<style') &&
    html.includes('kit95-checkbox') &&
    html.includes('kit95-groupbox') &&
    html.includes('kit95-scrollview') &&
    html.includes('Scrolled') &&
    html.includes('Inside')
);

const rootDisabledDivHtml = renderToStaticMarkup(
  React.createElement(
    React.Fragment,
    null,
    React.createElement(
      kit95.Button,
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

const scrollViewHtml = renderToStaticMarkup(
  h(kit95.ScrollView, { as: 'article', shadow: false }, 'Packed View')
);
assert.ok(
  scrollViewHtml.includes('<article ') &&
  scrollViewHtml.includes('data-shadow="false"') &&
  scrollViewHtml.includes('Packed View') &&
  !scrollViewHtml.includes(' as='),
  scrollViewHtml
);

const group = renderToStaticMarkup(
  h(kit95.GroupBox, { label: 'Options', disabled: true }, 'Nested')
);
assert.ok(group.startsWith('<fieldset ') && group.includes(' disabled=') && group.includes('<legend '), group);
`
  );

  // Native Node ESM runtime check
  execFileSync(process.execPath, ['src/runtime-check.mjs'], {
    cwd: consumerDir,
    stdio: 'inherit'
  });

  // Default Vite SSR build (no ssr.noExternal override) + Node execution
  execNodeCli(
    viteBin,
    ['build', '--ssr', 'src/runtime-check.mjs', '--outDir', 'dist-ssr'],
    { cwd: consumerDir, stdio: 'inherit' }
  );
  execFileSync(process.execPath, ['dist-ssr/runtime-check.js'], {
    cwd: consumerDir,
    stdio: 'inherit'
  });

  // Vite client build verifying CSS sideEffects keep imported theme and control stylesheets
  writeFileSync(
    join(consumerDir, 'index.html'),
    '<!doctype html><html><body><script type="module" src="/src/css-entry.js"></script></body></html>'
  );
  const allStandaloneCssImports = STANDALONE_CONTROLS.map(
    control => `import 'kit95/${control.slug}.css';`
  ).join('\n');
  writeFileSync(
    join(consumerDir, 'src/css-entry.js'),
    `import 'kit95/reset.css';\nimport 'kit95/common.css';\nimport 'kit95/themes/original.css';\nimport 'kit95/dist/themes/all.css';\n${allStandaloneCssImports}\n`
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
      bundledCss.includes('kit95-border-window') &&
      bundledCss.includes('kit95-disabled-text') &&
      bundledCss.includes('kit95-focus-outline') &&
      bundledCss.includes('kit95-scrollbars') &&
      bundledCss.includes('--kit95-material') &&
      bundledCss.includes('data-kit95-theme'),
    'Bundled Vite CSS missing expected reset or --kit95-* tokens'
  );
  for (const control of STANDALONE_CONTROLS) {
    for (const marker of control.cssMarkers) {
      assert.ok(
        bundledCss.includes(marker),
        `Bundled Vite CSS missing marker "${marker}" for kit95/${control.slug}.css`
      );
    }
  }

  // Verify unused Anchor CSS is tree-shaken from a packed Tabs store consumer
  const treeshakeDir = join(workDir, 'consumer-treeshake');
  mkdirSync(join(treeshakeDir, 'src'), { recursive: true });
  linkDirectory(consumerNodeModules, join(treeshakeDir, 'node_modules'));
  writeFileSync(
    join(treeshakeDir, 'index.html'),
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/src/tabs-store-entry.js"></script></body></html>'
  );
  writeFileSync(
    join(treeshakeDir, 'src/tabs-store-entry.js'),
    `import React from 'react';
import { createRoot } from 'react-dom/client';
import 'kit95/themes/original.css';
import 'kit95/tabs.css';
import 'kit95/window.css';
import 'kit95/groupbox.css';
import 'kit95/checkbox.css';
import 'kit95/number-input.css';
import {
  Checkbox,
  GroupBox,
  NumberInput,
  Tab,
  TabBody,
  Tabs,
  Window,
  WindowContent,
  WindowHeader
} from 'kit95';

createRoot(document.getElementById('root')).render(
  React.createElement(
    'div',
    { 'data-kit95-theme': 'original' },
    React.createElement(
      Window,
      null,
      React.createElement(WindowHeader, null, 'store.exe'),
      React.createElement(
        WindowContent,
        null,
        React.createElement(
          Tabs,
          { value: 0 },
          React.createElement(Tab, { value: 0 }, 'Shoes')
        ),
        React.createElement(
          TabBody,
          null,
          React.createElement(
            GroupBox,
            { label: 'Order:' },
            React.createElement(NumberInput, { defaultValue: 0 }),
            React.createElement(Checkbox, { label: 'Fast shipping' })
          )
        )
      )
    )
  )
);
`
  );
  execNodeCli(viteBin, ['build', '--outDir', 'dist'], {
    cwd: treeshakeDir,
    stdio: 'inherit'
  });
  const treeshakeAssetsDir = join(treeshakeDir, 'dist', 'assets');
  const treeshakeCss = readdirSync(treeshakeAssetsDir)
    .filter(file => file.endsWith('.css'))
    .map(file => readFileSync(join(treeshakeAssetsDir, file), 'utf8'))
    .join('\n');
  assert.ok(
    treeshakeCss.includes('.kit95-tab-row') &&
      !treeshakeCss.includes('.kit95-button[data-square]') &&
      !treeshakeCss.includes('.kit95-anchor')
  );
  const treeshakeJs = readdirSync(treeshakeAssetsDir)
    .filter(file => file.endsWith('.js'))
    .map(file => readFileSync(join(treeshakeAssetsDir, file), 'utf8'))
    .join('\n');
  assert.ok(
    !treeshakeJs.includes('kit95-anchor') &&
      !/[.]kit95-tab-row\s*[{]/.test(treeshakeJs) &&
      !treeshakeJs.includes('data-underline'),
    'The store JS contains an unused Anchor or embedded Tabs CSS'
  );

  const storeControls = new Set([
    'tabs',
    // NumberInput renders Button and Window styles header buttons.
    'button',
    'number-input',
    'window',
    'groupbox',
    'checkbox'
  ]);
  for (const control of STANDALONE_CONTROLS) {
    if (storeControls.has(control.slug)) continue;
    if (!control.extraEntries?.some(entry => entry.exportPath.endsWith('/dom')))
      continue;
    for (const marker of control.cssMarkers) {
      assert.ok(
        !treeshakeCss.includes(marker) &&
          !treeshakeJs.includes(marker.slice(1)),
        'Unused ' + control.slug + ' leaked into the store'
      );
    }
  }

  // Standalone controls consumer (React + react-dom only, NO styled-components)
  const standaloneDir = join(workDir, 'consumer-standalone-controls');
  const standaloneNodeModules = join(standaloneDir, 'node_modules');
  mkdirSync(join(standaloneDir, 'src'), { recursive: true });
  mkdirSync(standaloneNodeModules, { recursive: true });
  const standalonePkgDir = join(standaloneNodeModules, 'kit95');
  extractTarGz(join(workDir, tgzFile), standalonePkgDir, { strip: 1 });
  for (const dep of ['react', 'react-dom']) {
    linkDirectory(
      join(rootDir, 'node_modules', dep),
      join(standaloneNodeModules, dep)
    );
  }
  assert.ok(
    !existsSync(join(standaloneNodeModules, 'styled-components')),
    'Standalone controls consumer unexpectedly has styled-components'
  );
  writeFileSync(
    join(standaloneDir, 'package.json'),
    JSON.stringify(
      { name: 'kit95-standalone-controls-consumer', type: 'module' },
      null,
      2
    )
  );
  writeFileSync(
    join(standaloneDir, 'src/standalone-check.mjs'),
    buildStandaloneConsumerScript(STANDALONE_CONTROLS)
  );
  execFileSync(process.execPath, ['src/standalone-check.mjs'], {
    cwd: standaloneDir,
    stdio: 'inherit'
  });
  writeFileSync(
    join(standaloneDir, 'src/button-polymorphic-check.mjs'),
    `import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from 'kit95/button';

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
`
  );
  execFileSync(process.execPath, ['src/button-polymorphic-check.mjs'], {
    cwd: standaloneDir,
    stdio: 'inherit'
  });

  // Solid-only consumer (solid-js only, NO react, react-dom, or styled-components)
  const solidOnlyDir = join(workDir, 'consumer-solid-only');
  const solidOnlyNodeModules = join(solidOnlyDir, 'node_modules');
  mkdirSync(join(solidOnlyDir, 'src'), { recursive: true });
  mkdirSync(solidOnlyNodeModules, { recursive: true });
  const solidOnlyPkgDir = join(solidOnlyNodeModules, 'kit95');
  extractTarGz(join(workDir, tgzFile), solidOnlyPkgDir, { strip: 1 });
  linkDirectory(
    join(rootDir, 'node_modules', 'solid-js'),
    join(solidOnlyNodeModules, 'solid-js')
  );
  for (const forbidden of ['react', 'react-dom', 'styled-components']) {
    assert.ok(
      !existsSync(join(solidOnlyNodeModules, forbidden)),
      `Solid-only consumer unexpectedly has ${forbidden}`
    );
  }
  writeFileSync(
    join(solidOnlyDir, 'package.json'),
    JSON.stringify(
      { name: 'kit95-solid-only-consumer', type: 'module' },
      null,
      2
    )
  );
  writeFileSync(
    join(solidOnlyDir, 'src/solid-ssr-check.mjs'),
    `import assert from 'node:assert/strict';
import { createRoot } from 'solid-js';
import {
  createNumberInput,
  NUMBER_INPUT_CLASS_NAMES
} from 'kit95/number-input/solid';
import { createTabs, TABS_CLASS_NAMES } from 'kit95/tabs/solid';

assert.equal(TABS_CLASS_NAMES.list, 'kit95-tabs');
assert.equal(NUMBER_INPUT_CLASS_NAMES.root, 'kit95-number-input');
let dispose = () => {};
const { tabs, numberInput } = createRoot(cleanup => {
  dispose = cleanup;
  return {
    tabs: createTabs({
      items: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C' },
        { value: 'd', label: 'D' }
      ],
      defaultValue: 'a',
      rows: 2
    }),
    numberInput: createNumberInput({
      defaultValue: 4,
      min: 0,
      max: 5,
      step: 2
    })
  };
});
assert.equal(tabs.value(), 'a');
assert.equal(tabs.isMultiRow(), true);
assert.deepEqual(
  tabs.orderedRows().map(row => row.index),
  [1, 0]
);
assert.equal(tabs.getListProps().class, 'kit95-tabs');
assert.equal(numberInput.value(), 4);
assert.equal(numberInput.getRootProps().class, 'kit95-number-input');
assert.equal(numberInput.getIncrementButtonProps()['aria-label'], 'Increment');
dispose();
`
  );
  execFileSync(process.execPath, ['src/solid-ssr-check.mjs'], {
    cwd: solidOnlyDir,
    stdio: 'inherit'
  });
  writeFileSync(
    join(solidOnlyDir, 'src/solid-check.mjs'),
    `import assert from 'node:assert/strict';
import { createRoot, flush } from 'solid-js';
import {
  createNumberInput,
  NUMBER_INPUT_CLASS_NAMES
} from 'kit95/number-input/solid';
import { createTabs, TABS_CLASS_NAMES } from 'kit95/tabs/solid';

assert.equal(TABS_CLASS_NAMES.list, 'kit95-tabs');
assert.equal(NUMBER_INPUT_CLASS_NAMES.root, 'kit95-number-input');
let dispose = () => {};
const { tabs, offGrid, precision } = createRoot(cleanup => {
  dispose = cleanup;
  return {
    tabs: createTabs({
      items: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C' },
        { value: 'd', label: 'D' }
      ],
      defaultValue: 'a',
      rows: 2
    }),
    offGrid: createNumberInput({
      defaultValue: 4,
      min: 0,
      max: 5,
      step: 2
    }),
    precision: createNumberInput({
      styled: false,
      defaultValue: 0,
      step: 0.001
    })
  };
});
try {
  assert.equal(tabs.value(), 'a');
  assert.equal(tabs.isMultiRow(), true);
  assert.deepEqual(
    tabs.orderedRows().map(row => row.index),
    [1, 0]
  );
  assert.equal(tabs.getListProps().class, 'kit95-tabs');
  assert.equal(tabs.select('c'), true);
  flush();
  assert.equal(tabs.value(), 'c');
  assert.deepEqual(
    tabs.orderedRows().map(row => row.index),
    [0, 1]
  );

  assert.equal(offGrid.getRootProps().class, 'kit95-number-input');
  assert.equal(offGrid.stepUp(), 4);
  flush();
  assert.equal(offGrid.value(), 4);
  assert.equal(offGrid.stepDown(), 2);
  flush();
  assert.equal(offGrid.value(), 2);

  assert.equal(precision.getRootProps().class, undefined);
  assert.equal(precision.stepUp(), 0.001);
  flush();
  assert.equal(precision.stepUp(), 0.002);
  flush();
  assert.equal(precision.value(), 0.002);
  assert.equal(precision.stepDown(), 0.001);
  flush();
  assert.equal(precision.value(), 0.001);
} finally {
  dispose();
}
`
  );
  execFileSync(
    process.execPath,
    ['--conditions=browser', 'src/solid-check.mjs'],
    {
      cwd: solidOnlyDir,
      stdio: 'inherit'
    }
  );

  // Fresh default npm install in a CSS-only consumer (no React, react-dom, solid-js, or styled-components)
  const cssOnlyDir = join(workDir, 'consumer-css-only');
  mkdirSync(join(cssOnlyDir, 'src'), { recursive: true });
  writeFileSync(
    join(cssOnlyDir, 'package.json'),
    JSON.stringify(
      { name: 'kit95-css-only-consumer', private: true, type: 'module' },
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
  for (const forbidden of [
    '@angular/core',
    'react',
    'react-dom',
    'solid-js',
    'styled-components',
    'svelte',
    'vue'
  ]) {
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
    ['kit95'],
    `Unexpected packages installed for CSS-only consumer: ${installedTopLevel.join(', ')}`
  );

  // A fresh process records every import, including modules the other checks cache.
  writeFileSync(
    join(cssOnlyDir, 'src/direct-number-input.mjs'),
    `import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { gzipSync } from 'node:zlib';

const modules = new Set();
const hooks = registerHooks({
  load(url, context, nextLoad) {
    modules.add(url);
    return nextLoad(url, context);
  }
});
await import('kit95/number-input/dom');
hooks.deregister();

let bytes = 0;
for (const url of modules) {
  bytes += gzipSync(readFileSync(new URL(url)), { level: 6 }).length;
}
console.log('NumberInput DOM: ' + modules.size + ' modules, ' + bytes + ' B gzip');
assert.ok(modules.size <= 5, 'NumberInput DOM exceeds five modules');
assert.ok(bytes <= 6300, 'NumberInput DOM exceeds 6,300 gzip bytes');
`
  );
  execFileSync(process.execPath, ['src/direct-number-input.mjs'], {
    cwd: cssOnlyDir,
    stdio: 'inherit'
  });

  const serverImport = [
    "import * as fields from 'kit95/fields/server';",
    "import { renderTable } from 'kit95/table/server';",
    "import { renderTabLinks, renderTabs } from 'kit95/tabs/server';"
  ].join('\n');
  const frameworkNeutralImports = [
    serverImport,
    "import { renderControl } from 'kit95/server';",
    "import { hydrateControl } from 'kit95/hydrate';"
  ];
  const frameworkNeutralAssertions = [
    "const sections = { ariaLabel: 'Print', items: [{ panelId: 'paper', label: 'Paper', panel: 'A & B' }] };",
    'assert.match(renderTabLinks(sections), /href="#paper"/);',
    'assert.match(renderTabs(sections), /A &amp; B/);',
    "assert.match(renderTable({ caption: 'A & B', bodies: [] }), /A &amp; B/);",
    "assert.match(fields.renderButton({ children: 'A & B' }), /A &amp; B/);",
    "assert.match(fields.renderAnchor({ href: '#help' }), /kit95-anchor/);",
    'assert.match(fields.renderTextInput({ multiline: true }), /<textarea/);',
    'assert.match(fields.renderCheckbox(), /kit95-checkbox__input/);',
    'assert.match(fields.renderRadio(), /kit95-switch__input/);',
    'assert.match(fields.renderColorInput(), /kit95-color-input__preview/);',
    'assert.match(fields.renderSelectNative(), /kit95-select__native/);',
    'assert.match(fields.renderSlider(), /kit95-slider-input/);',
    'assert.match(fields.renderNumberInput(), /kit95-number-input__input/);'
  ];
  for (const control of STANDALONE_CONTROLS) {
    for (const extra of control.extraEntries ?? []) {
      if (!extra.frameworkNeutral) {
        continue;
      }
      const subpath = extra.exportPath.replace(/^\.\//, '');
      const ns = `neutral_${toIdentifierSuffix(subpath)}`;
      frameworkNeutralImports.push(
        `import * as ${ns} from 'kit95/${subpath}';`
      );
      for (const name of extra.namedExports ?? []) {
        frameworkNeutralAssertions.push(
          `assert.equal(typeof ${ns}.${name}, 'function');`
        );
      }
    }
  }

  // A type-only import of a framework can break TypeScript consumers even
  // when the same module runs without that framework in JavaScript.
  writeFileSync(
    join(cssOnlyDir, 'src/neutral.ts'),
    frameworkNeutralImports.join('\n') +
      `
const options = { name: 'notes', multiline: true, defaultValue: 'Hello' };
const html: string = renderControl(document, neutral_text_input_dom.mountTextInput, options);
const host = document.createElement('div');
host.innerHTML = html;
const binding = hydrateControl(host, neutral_text_input_dom.mountTextInput, options);
binding.update({ name: 'notes' });
binding.destroy();`
  );
  writeFileSync(
    join(cssOnlyDir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2026',
        module: 'Preserve',
        strict: true,
        types: [],
        noEmit: true,
        skipLibCheck: false
      },
      files: ['src/neutral.ts']
    })
  );
  execNodeCli(tscBin, ['-p', '.'], { cwd: cssOnlyDir, stdio: 'inherit' });

  // A server can compile the form template without installing DOM types.
  writeFileSync(join(cssOnlyDir, 'src/server.ts'), serverImport);
  writeFileSync(
    join(cssOnlyDir, 'tsconfig.server.json'),
    JSON.stringify({
      extends: './tsconfig.json',
      compilerOptions: { lib: ['ES2026'] },
      files: ['src/server.ts']
    })
  );
  execNodeCli(tscBin, ['-p', 'tsconfig.server.json'], {
    cwd: cssOnlyDir,
    stdio: 'inherit'
  });

  writeFileSync(
    join(cssOnlyDir, 'src/css-only-check.mjs'),
    `import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
${frameworkNeutralImports.join('\n')}
import themes from 'kit95/themes';
import { themeToCss, themesToCss } from 'kit95/themes/css';
import { checkServerControls } from ${JSON.stringify(new URL('./check-server-controls.mjs', import.meta.url).href)};

await checkServerControls(path => import('kit95/' + path));
${frameworkNeutralAssertions.join('\n')}
const names = Object.keys(themes);
assert.equal(names.length, 59);
for (const name of names) {
  const expected = themeToCss(themes[name]);
  for (const spec of [
    \`kit95/themes/\${name}.css\`,
    \`kit95/dist/themes/\${name}.css\`
  ]) {
    const filePath = fileURLToPath(import.meta.resolve(spec));
    assert.ok(existsSync(filePath), spec);
    assert.equal(readFileSync(filePath, 'utf8'), expected, spec);
  }
}
const expectedAll = themesToCss(themes);
for (const spec of ['kit95/themes/all.css', 'kit95/dist/themes/all.css']) {
  const filePath = fileURLToPath(import.meta.resolve(spec));
  assert.ok(existsSync(filePath), spec);
  assert.equal(readFileSync(filePath, 'utf8'), expectedAll, spec);
}
const resetCss = readFileSync(
  fileURLToPath(import.meta.resolve('kit95/reset.css')),
  'utf8'
);
assert.ok(
  resetCss.includes('border-collapse: collapse;') &&
    resetCss.includes('-moz-appearance: textfield;'),
  'kit95/reset.css missing expected reset rules'
);
assert.equal(
  readFileSync(fileURLToPath(import.meta.resolve('kit95/dist/reset.css')), 'utf8'),
  resetCss,
  'kit95/dist/reset.css does not match kit95/reset.css'
);
const commonCss = readFileSync(
  fileURLToPath(import.meta.resolve('kit95/common.css')),
  'utf8'
);
assert.ok(
  commonCss.includes('.kit95-border-window') &&
    commonCss.includes('.kit95-disabled-text') &&
    commonCss.includes('.kit95-focus-outline') &&
    commonCss.includes('.kit95-flat-box') &&
    commonCss.includes('.kit95-hatched') &&
    commonCss.includes('.kit95-scrollbars'),
  'kit95/common.css missing expected shared rules'
);
assert.equal(
  readFileSync(fileURLToPath(import.meta.resolve('kit95/dist/common.css')), 'utf8'),
  commonCss,
  'kit95/dist/common.css does not match kit95/common.css'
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
    `${allStandaloneCssImports}\nimport 'kit95/themes/original.css';\nimport 'kit95/dist/themes/all.css';\n`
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
    cssOnlyBundled.includes('--kit95-material') &&
      cssOnlyBundled.includes('data-kit95-theme'),
    'CSS-only Vite client build missing expected --kit95-* tokens'
  );
  for (const control of STANDALONE_CONTROLS) {
    for (const marker of control.cssMarkers) {
      assert.ok(
        cssOnlyBundled.includes(marker),
        `CSS-only Vite build dropped "${marker}" from kit95/${control.slug}.css`
      );
    }
  }
  const globalResetTableRule =
    /(?:^|[}\s])table\{border-collapse:collapse;border-spacing:0\}/;
  const globalResetQuotesRule = /(?:^|[}\s])blockquote,q\{quotes:none\}/;
  assert.ok(
    !globalResetTableRule.test(cssOnlyBundled) &&
      !globalResetQuotesRule.test(cssOnlyBundled),
    'Reset CSS should remain opt-in when kit95/reset.css is not imported'
  );

  writeFileSync(
    join(cssOnlyDir, 'src/main.js'),
    `import 'kit95/reset.css';\n${allStandaloneCssImports}\nimport 'kit95/themes/original.css';\n`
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
      globalResetQuotesRule.test(cssOnlyBundledWithReset),
    'Vite dropped opt-in kit95/reset.css'
  );
  for (const control of STANDALONE_CONTROLS) {
    for (const marker of control.cssMarkers) {
      assert.ok(
        cssOnlyBundledWithReset.includes(marker),
        `CSS-only Vite build with reset dropped "${marker}" from kit95/${control.slug}.css`
      );
    }
  }

  // Vue-only consumer: needs vue, but not react, react-dom, or styled-components.
  const vueOnlyDir = join(workDir, 'consumer-vue-only');
  const vueOnlyNodeModules = join(vueOnlyDir, 'node_modules');
  mkdirSync(join(vueOnlyDir, 'src'), { recursive: true });
  mkdirSync(vueOnlyNodeModules, { recursive: true });
  extractTarGz(join(workDir, tgzFile), join(vueOnlyNodeModules, 'kit95'), {
    strip: 1
  });
  linkDirectory(
    join(rootDir, 'node_modules', 'vue'),
    join(vueOnlyNodeModules, 'vue')
  );
  writeFileSync(
    join(vueOnlyDir, 'package.json'),
    JSON.stringify({ name: 'kit95-vue-only-consumer', type: 'module' }, null, 2)
  );
  writeFileSync(
    join(vueOnlyDir, 'src/vue-check.mjs'),
    `import assert from 'node:assert/strict';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import {
  NumberInput as VueNumberInput,
  useNumberInput
} from 'kit95/number-input/vue';
import { SelectNative } from 'kit95/select/vue';
import { Tab, TabBody, Tabs, useTabs } from 'kit95/tabs/vue';

const paper = await renderToString(h(SelectNative, {
  options: {
    hydrate: true, name: 'paper', multiple: true, defaultValue: ['a4'],
    options: [{ label: 'ISO', options: [{ value: 'a4', label: 'A4 & A5' }] }]
  }
}));
assert.match(paper, /<select [^>]*name="paper"/);
assert.ok(paper.includes('<optgroup label="ISO">'), paper);
assert.ok(paper.includes('selected>A4 &amp; A5</option>'), paper);
assert.equal(typeof useTabs, 'function');
assert.equal(typeof useNumberInput, 'function');
const app = createSSRApp({
  render() {
    return h('div', [
      h(
        Tabs,
        { modelValue: 'a', rows: 2, idPrefix: 'ssr' },
        {
          default: () => [
            h(Tab, { value: 'a' }, () => 'General'),
            h(Tab, { value: 'b' }, () => 'Display'),
            h(Tab, { value: 'c' }, () => 'Sound'),
            h(Tab, { value: 'd', disabled: true }, () => 'Printer')
          ]
        }
      ),
      h(
        TabBody,
        { id: 'ssr-panel-0', tabId: 'ssr-tab-0', selected: true },
        () => 'General panel'
      ),
      h(VueNumberInput, {
        modelValue: 4,
        min: 0,
        max: 5,
        step: 2,
        width: 130,
        name: 'evenCount',
        'aria-label': 'Even count'
      }),
      h(VueNumberInput, {
        defaultValue: 0.001,
        step: 0.001,
        styled: false,
        id: 'headless-qty',
        'aria-label': 'Headless precision'
      })
    ]);
  }
});
const html = await renderToString(app);
assert.ok(html.includes('role="tablist"'), html);
assert.ok(html.includes('data-multi-row="true"'), html);
assert.ok(html.includes('aria-selected="true"'), html);
assert.ok(html.includes('aria-controls="ssr-panel-0"'), html);
assert.ok(html.includes('aria-labelledby="ssr-tab-0"'), html);
assert.ok(html.includes('kit95-tab-body'), html);
assert.ok(html.includes('kit95-number-input'), html);
assert.ok(html.includes('aria-label="Even count"'), html);
assert.ok(html.includes('aria-label="Increment"'), html);
assert.ok(html.includes('aria-label="Decrement"'), html);
assert.ok(html.includes('id="headless-qty"'), html);
assert.ok(html.includes('step="0.001"'), html);
assert.ok(!html.includes('<style'), html);
`
  );
  execFileSync(process.execPath, ['src/vue-check.mjs'], {
    cwd: vueOnlyDir,
    stdio: 'inherit'
  });

  // Force Vite to resolve the Node condition while bundling the server entry.
  writeFileSync(
    join(vueOnlyDir, 'vite.config.mjs'),
    "export default { ssr: { noExternal: ['kit95'] } };"
  );
  execNodeCli(viteBin, ['build', '--ssr', 'src/vue-check.mjs'], {
    cwd: vueOnlyDir,
    stdio: 'inherit'
  });
  execFileSync(process.execPath, ['dist/vue-check.js'], {
    cwd: vueOnlyDir,
    stdio: 'inherit'
  });

  // Standalone React entries need React but not styled-components.
  linkDirectory(
    join(rootDir, 'node_modules', 'react'),
    join(cssOnlyNodeModules, 'react')
  );
  for (const control of STANDALONE_CONTROLS) {
    execFileSync(
      process.execPath,
      ['--input-type=module', '-e', `import 'kit95/${control.slug}'`],
      {
        cwd: cssOnlyDir,
        stdio: 'inherit'
      }
    );
  }

  // TypeScript 7.1 checks (nodenext + bundler, including kit95/dist/types and CSS helpers)
  const standaloneTypeChecks =
    buildStandaloneTypeChecksSource(STANDALONE_CONTROLS);
  writeFileSync(
    join(consumerDir, 'src/types-check.tsx'),
    `import React from 'react';
import {
  ANCHOR_CLASS_NAME,
  Anchor,
  type AnchorProps,
  BUTTON_CLASS_NAME,
  Button,
  type ButtonProps,
  CHECKBOX_CLASS_NAME,
  Checkbox,
  type CheckboxProps,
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
  styleReset,
  THEME_ATTRIBUTE,
  THEME_COLOR_KEYS,
  THEME_CSS_VAR_PREFIX,
  type ThemeColorKey,
  type ThemeCssVarName,
  type ThemeToCssOptions,
  type ThemesToCssOptions,
  WINDOW_CLASS_NAME,
  WINDOW_CONTENT_CLASS_NAME,
  WINDOW_HEADER_CLASS_NAME,
  WINDOW_RESIZE_HANDLE_CLASS_NAME,
  Window,
  WindowContent,
  type WindowContentProps,
  WindowHeader,
  type WindowHeaderProps,
  type WindowProps,
  cssVarTheme,
  themeCssVars,
  themeToCss,
  themeToCssVariables,
  themeTokenToCssVar,
  themesToCss
} from 'kit95';
${standaloneTypeChecks.imports}
import type { Color, Theme } from 'kit95/types';
import type { Theme as DistTheme, WindowsTheme } from 'kit95/dist/types';
import themes from 'kit95/themes';
import {
  type ThemeColorKey as SubpathThemeColorKey,
  type ThemeCssVarName as SubpathThemeCssVarName,
  type ThemeToCssOptions as SubpathThemeToCssOptions,
  cssVarTheme as subpathCssVarTheme,
  themeToCss as subpathThemeToCss
} from 'kit95/themes/css';
import {
  type ThemesToCssOptions as DistThemesToCssOptions,
  themesToCss as distThemesToCss
} from 'kit95/dist/themes/css';
import original from 'kit95/themes/original';
import originalDist from 'kit95/dist/themes/original';
import {
  createAngularNumberInput,
  type AngularNumberInputOptions
} from 'kit95/number-input/angular';
import {
  createNumberInputController,
  createNumberInputState,
  stepNumberValue,
  type NumberInputStateOptions
} from 'kit95/number-input/core';
import {
  NumberInput as VueNumberInput,
  useNumberInput,
  type UseNumberInputOptions,
  type VueNumberInputProps
} from 'kit95/number-input/vue';
import {
  attachSvelteNumberInput,
  createSvelteNumberInput,
  svelteNumberInput,
  type SvelteNumberInputOptions
} from 'kit95/number-input/svelte';
import { createTabsController, createTabsState, type TabsStateOptions } from 'kit95/tabs/core';

import { renderControl } from 'kit95/server';
import { hydrateControl } from 'kit95/hydrate';
import { connectHydratedControl } from 'kit95/hydrate/angular';
import { createHydratedControl } from 'kit95/hydrate/solid';
import { attachHydratedControl } from 'kit95/hydrate/svelte';
import { useHydratedControl } from 'kit95/hydrate/vue';

${standaloneTypeChecks.statements}
export function serverHosts(
  host: HTMLElement,
  angular: Parameters<typeof connectHydratedControl>[0],
  vue: import('vue').ShallowRef<HTMLElement | undefined>
) {
  const tree = extra_tree_view_dom_mountTreeView;
  const select = extra_select_dom_mountSelect;
  const folders = () => ({ tree: [{ id: 1, label: 'Files' }] });
  const sizes = () => ({ options: [{ value: 2, label: 'Large' }] });
  renderControl(document, tree, folders());
  renderControl(document, select, sizes());
  hydrateControl(host, tree, folders()).update({ ...folders(), selected: 1 });
  hydrateControl(host, select, sizes()).update({ value: 2 });
  connectHydratedControl(angular, tree, folders);
  connectHydratedControl(angular, select, sizes);
  createHydratedControl(tree, folders);
  attachHydratedControl(select, sizes);
  useHydratedControl(vue, tree, folders);
  renderControl(document, select<number>, {
    ...sizes(), formatDisplay: option => option.value.toFixed()
  });
  // @ts-expect-error TreeView requires its items.
  renderControl(document, tree, {});
  // @ts-expect-error Select values must be strings or numbers.
  hydrateControl(host, select, { value: false });
}
export function forwardAngularNumberInput(options: AngularNumberInputOptions) {
  const adapter = createAngularNumberInput(options);
  void [
    adapter.value(),
    adapter.inputValue(),
    adapter.rootAttrs(),
    adapter.fieldAttrs(),
    adapter.inputAttrs(),
    adapter.incrementButtonAttrs(),
    adapter.decrementButtonAttrs()
  ];
}
export function forwardNumberInput(
  el: HTMLElement,
  options: NumberInputStateOptions
) {
  createNumberInputController(el, options);
  const state = createNumberInputState(options);
  void stepNumberValue(state.value, 'up', {
    min: state.min,
    max: state.max,
    step: state.step
  });
  const vueProps: VueNumberInputProps = {
    modelValue: state.value,
    min: state.min,
    max: state.max,
    step: state.step,
    styled: false
  };
  const vueOpts: UseNumberInputOptions = {
    value: () => state.value,
    step: state.step
  };
  const vueNumberInput = useNumberInput(vueOpts);
  void [VueNumberInput, vueProps, vueNumberInput.state.value.inputValue];
}
export function forwardSvelteNumberInput(
  el: HTMLElement,
  options: SvelteNumberInputOptions
) {
  const ni = createSvelteNumberInput(options);
  void [
    ni.rootProps,
    ni.fieldProps,
    ni.inputProps,
    ni.buttonsProps,
    ni.incrementButtonProps,
    ni.decrementButtonProps,
    ni.getIconProps('up')
  ];
  const cleanup = attachSvelteNumberInput(options)(el);
  cleanup();
  const action = svelteNumberInput(el, options);
  action.update(options);
  action.destroy();
}
export function forwardTabs(el: HTMLElement, options: TabsStateOptions<string>) {
  const { items, ...props } = options;
  createTabsController(el, options);
  for (const tab of createTabsState(options).tabs) {
    if ('id' in tab) document.getElementById(tab.id);
    if ('panelId' in tab) document.getElementById(tab.panelId);
  }
  return <Standalone_tabs_Tabs {...props} />;
}
const tabs = <Standalone_tabs_Tabs value={1}><Standalone_tabs_Tab value={1}>Settings</Standalone_tabs_Tab></Standalone_tabs_Tabs>;
const panel = <Standalone_tabs_TabBody>Settings</Standalone_tabs_TabBody>;
void [tabs, panel];
export const datePickerExample = <Standalone_date_picker_DatePicker
  date="1995-08-24"
  onAccept={chosen => { const date: string = chosen; void date; }}
  onCancel={event => event.currentTarget.focus()}
  ref={React.createRef<HTMLDivElement>()}
/>;
const chosenDay: number | undefined = extra_date_picker_core_parseDatePickerDate('1995-08-24')?.day;
void chosenDay;

const selectOptions = [{value: 1, label:'January'}, {value: 2, label: 'February', disabled: true}] as const;
export function typedMenus(host: HTMLElement, element: Parameters<typeof extra_select_angular_connectSelect>[0]) {
  const menu = extra_select_dom_mountSelect(host, {
    options: selectOptions,
    formatOption(option) { return document.createTextNode(option.value.toFixed()); }
  });
  menu.update({ options: [{value: 'one'}], formatDisplay: option => option.value.toUpperCase() });
  extra_select_solid_createSelect(() => ({ options: selectOptions, formatOption: option => option.value.toFixed() }));
  extra_select_svelte_attachSelect(() => ({ options: selectOptions, formatOption: option => option.value.toFixed() }));
  extra_select_angular_connectSelect(element, () => ({ options: selectOptions, formatOption: option => option.value.toFixed() }));
  const options: import('kit95/select/vue').SelectOptions<number> = {
    options: selectOptions, formatOption: option => option.value.toFixed()
  };
  const vue: InstanceType<typeof extra_select_vue_Select>['$props']['options'] = options;
  void vue;
}
export const selectExamples = <>
  <Standalone_select_Select
    options={selectOptions}
    defaultValue={1}
    formatOption={option => <strong>{option.value.toFixed()}</strong>}
    formatDisplay={option => <span>{option.label}</span>}
    ref={React.createRef<Standalone_select_SelectRef>()}
    onChange={option => { const month: number = option.value; void month; }}
  />
  <Standalone_select_SelectNative
    options={[{value:'1',label:'January'}]}
    ref={React.createRef<HTMLSelectElement>()}
    onChange={option => { const month: string = option.value; void month; }}
  />
  <Standalone_select_SelectNative
    multiple
    options={[{label:'Months',options:[{value:'1'},{value:'2',disabled:true}]}]}
    defaultValue={['1'] as const}
    onChange={(options, { fromEvent }) => {
      const months: string[] = options.map(option => option.value);
      const field: HTMLSelectElement = fromEvent.currentTarget;
      void months;
      void field;
    }}
  />
</>;
const monthState = extra_select_core_getSelectState(selectOptions, 1);
const monthValue: number | undefined = monthState.selectedOption?.value;
void monthValue;

export const inputExamples = <>
  <Standalone_text_input_TextInput
    type="search"
    ref={React.createRef<HTMLInputElement>()}
    onChange={event => event.currentTarget.select()}
  />
  <Standalone_text_input_TextInput
    multiline
    rows={3}
    ref={React.createRef<HTMLTextAreaElement>()}
    onChange={event => { const rows: number = event.currentTarget.rows; void rows; }}
  />
  <Standalone_radio_Radio
    label={0}
    value={false}
    ref={React.createRef<HTMLInputElement>()}
    onChange={event => { const checked: boolean = event.currentTarget.checked; void checked; }}
  />
  <Standalone_color_input_ColorInput
    defaultValue="#008080"
    ref={React.createRef<HTMLInputElement>()}
    onChange={event => { const color: string = event.currentTarget.value; void color; }}
  />
</>;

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
const standaloneAnchorProps: Standalone_anchor_AnchorProps = { underline: true };
const anchorClass: string = ANCHOR_CLASS_NAME + standalone_anchor_ANCHOR_CLASS_NAME;
const props: ButtonProps = { primary: true };
const standaloneProps: Standalone_button_ButtonProps = { primary: true };
const checkboxProps: CheckboxProps = { label: 'Check' };
const standaloneCheckboxProps: Standalone_checkbox_CheckboxProps = {
  label: 'Standalone Check'
};
const numberInputProps: NumberInputProps = { defaultValue: 3, width: 130 };
const standaloneNumberInputProps: Standalone_number_input_NumberInputProps = {
  defaultValue: 3,
  variant: 'flat'
};
const numberInputClass: string =
  NUMBER_INPUT_CLASS_NAME + standalone_number_input_NUMBER_INPUT_CLASS_NAME;
const windowProps: WindowProps = { resizable: true, shadow: false };
const standaloneWindowProps: Standalone_window_WindowProps = { resizable: true };
const windowHeaderProps: WindowHeaderProps = { active: false };
const standaloneWindowHeaderProps: Standalone_window_WindowHeaderProps = {
  active: true
};
const windowContentProps: WindowContentProps = {};
const standaloneWindowContentProps: Standalone_window_WindowContentProps = {};
const windowClasses: string =
  WINDOW_CLASS_NAME +
  WINDOW_HEADER_CLASS_NAME +
  WINDOW_CONTENT_CLASS_NAME +
  WINDOW_RESIZE_HANDLE_CLASS_NAME +
  standalone_window_WINDOW_CLASS_NAME +
  standalone_window_WINDOW_HEADER_CLASS_NAME +
  standalone_window_WINDOW_CONTENT_CLASS_NAME +
  standalone_window_WINDOW_RESIZE_HANDLE_CLASS_NAME;
const groupBoxProps: GroupBoxProps = { label: 'Box', variant: 'flat' };
const standaloneGroupBoxProps: Standalone_groupbox_GroupBoxProps = {
  label: 'Standalone Box'
};
const scrollViewProps: ScrollViewProps = { shadow: false };
const standaloneScrollViewProps: Standalone_scrollview_ScrollViewProps = {
  shadow: true
};
const controlClasses: string =
  BUTTON_CLASS_NAME +
  standalone_button_BUTTON_CLASS_NAME +
  CHECKBOX_CLASS_NAME +
  standalone_checkbox_CHECKBOX_CLASS_NAME +
  GROUP_BOX_CLASS_NAME +
  GROUP_BOX_LEGEND_CLASS_NAME +
  standalone_groupbox_GROUP_BOX_CLASS_NAME +
  standalone_groupbox_GROUP_BOX_LEGEND_CLASS_NAME +
  SCROLL_VIEW_CLASS_NAME +
  SCROLL_VIEW_CONTENT_CLASS_NAME +
  standalone_scrollview_SCROLL_VIEW_CLASS_NAME +
  standalone_scrollview_SCROLL_VIEW_CONTENT_CLASS_NAME;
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
const unparameterizedStandaloneButtonProps: Standalone_button_ButtonProps = {
  as: 'div',
  disabled: true
};
const explicitRootAnchorButtonProps: ButtonProps<'a'> = {
  as: 'a',
  disabled: true,
  href: '#explicit-root',
  ref: anchorRef
};
const explicitStandaloneAnchorButtonProps: Standalone_button_ButtonProps<'a'> = {
  as: 'a',
  disabled: true,
  href: '#explicit-standalone',
  ref: anchorRef
};

export function App() {
  return (
    <div data-kit95-theme={t1.name} data-other={t2.name + t3.name + t4.name}>
      <Window
        {...windowProps}
        data-anchor-class={anchorClass}
        data-control-classes={controlClasses}
        data-number-input-class={numberInputClass}
        data-window-classes={windowClasses}
        data-color={color}
        data-css-len={cssText.length}
      >
        <WindowHeader {...windowHeaderProps}>Title</WindowHeader>
        <WindowContent {...windowContentProps}>
          <Anchor href='#' {...anchorProps}>Link</Anchor>
          <Standalone_anchor_Anchor href='#' {...standaloneAnchorProps}>
            Standalone Link
          </Standalone_anchor_Anchor>
          <NumberInput {...numberInputProps} />
          <Standalone_number_input_NumberInput {...standaloneNumberInputProps} />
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
          <Standalone_button_Button {...standaloneProps}>
            Standalone
          </Standalone_button_Button>
          <Standalone_button_Button {...unparameterizedStandaloneButtonProps}>
            Standalone Props Div
          </Standalone_button_Button>
          <Standalone_button_Button {...explicitStandaloneAnchorButtonProps}>
            Standalone Explicit Anchor
          </Standalone_button_Button>
          <Standalone_button_Button
            as='a'
            href='#standalone'
            ref={anchorRef}
            disabled
          >
            Standalone Anchor
          </Standalone_button_Button>
          <Standalone_button_Button as='div' ref={divRef} disabled>
            Standalone Div
          </Standalone_button_Button>
          <Standalone_button_Button
            as={CustomAnchor}
            href='#standalone-custom'
            ref={anchorRef}
            disabled
          >
            Standalone Custom Anchor
          </Standalone_button_Button>
          <Standalone_button_StyledButton {...standaloneProps}>
            Standalone Styled
          </Standalone_button_StyledButton>
          <Checkbox {...checkboxProps} />
          <Standalone_checkbox_Checkbox {...standaloneCheckboxProps} />
          <Standalone_window_Window {...standaloneWindowProps}>
            <Standalone_window_WindowHeader {...standaloneWindowHeaderProps}>
              Standalone
            </Standalone_window_WindowHeader>
            <Standalone_window_WindowContent {...standaloneWindowContentProps}>
              Body
            </Standalone_window_WindowContent>
          </Standalone_window_Window>
          <GroupBox {...groupBoxProps}>Root Box</GroupBox>
          <Standalone_groupbox_GroupBox {...standaloneGroupBoxProps}>
            Standalone Box
          </Standalone_groupbox_GroupBox>
          <ScrollView {...scrollViewProps}>Root Scroll</ScrollView>
          <Standalone_scrollview_ScrollView {...standaloneScrollViewProps}>
            Standalone Scroll
          </Standalone_scrollview_ScrollView>
        </WindowContent>
      </Window>
    </div>
  );
}
`
  );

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
          exactOptionalPropertyTypes: true,
          noPropertyAccessFromIndexSignature: true,
          noUncheckedIndexedAccess: true,
          noEmit: true,
          skipLibCheck: true
        },
        include: ['src/types-check.tsx']
      })
    );
    execNodeCli(tscBin, ['-p', cfg], { cwd: consumerDir, stdio: 'inherit' });
  }

  if (process.argv[2] === '--examples') {
    const { verifyExamples } = await import('./verify-examples.mjs');
    const examplesDir = process.argv[3]
      ? resolve(process.argv[3])
      : join(workDir, 'examples');
    await verifyExamples(join(workDir, tgzFile), examplesDir);
  }

  console.log(
    `verify-package: all checks passed (${STANDALONE_CONTROLS.length} standalone controls, ${staticExportTargets.length} static export targets)`
  );
} finally {
  removeDir(workDir);
}
