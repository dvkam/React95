// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  STANDALONE_CONTROLS,
  buildPackageExports,
  collectStaticExportTargets,
  findRemovedExportSubpaths,
  getControlPackageExports,
  getStandaloneCssCopies,
  getStandaloneViteEntries,
  validateStandaloneControls,
  type StandaloneControl
} from './standalone-controls.ts';

const rootDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../packages/kit95'
);

const SHIPPED_SUBPATHS: readonly string[] = [
  '.',
  './react',
  './controls.css',
  './reset.css',
  './dist/reset.css',
  './common.css',
  './dist/common.css',
  './types',
  './dist/types',
  './anchor',
  './anchor.css',
  './Anchor/Anchor.css',
  './dist/Anchor/Anchor.css',
  './app-bar',
  './app-bar.css',
  './AppBar/AppBar.css',
  './dist/AppBar/AppBar.css',
  './avatar',
  './avatar.css',
  './Avatar/Avatar.css',
  './dist/Avatar/Avatar.css',
  './button',
  './button.css',
  './Button/Button.css',
  './dist/Button/Button.css',
  './checkbox',
  './checkbox.css',
  './Checkbox/Checkbox.css',
  './dist/Checkbox/Checkbox.css',
  './color-input',
  './color-input.css',
  './ColorInput/ColorInput.css',
  './dist/ColorInput/ColorInput.css',
  './counter',
  './counter.css',
  './Counter/Counter.css',
  './dist/Counter/Counter.css',
  './date-picker',
  './date-picker/core',
  './date-picker.css',
  './DatePicker/DatePicker.css',
  './dist/DatePicker/DatePicker.css',
  './file-drop-field',
  './file-drop-field/core',
  './file-drop-field.css',
  './FileDropField/FileDropField.css',
  './dist/FileDropField/FileDropField.css',
  './filter-bar',
  './filter-bar/react',
  './filter-bar/dom',
  './filter-bar/angular',
  './filter-bar/solid',
  './filter-bar/svelte',
  './filter-bar/vue',
  './filter-bar.css',
  './FilterBar/FilterBar.css',
  './dist/FilterBar/FilterBar.css',
  './frame',
  './frame.css',
  './Frame/Frame.css',
  './dist/Frame/Frame.css',
  './groupbox',
  './groupbox.css',
  './GroupBox/GroupBox.css',
  './dist/GroupBox/GroupBox.css',
  './handle',
  './handle.css',
  './Handle/Handle.css',
  './dist/Handle/Handle.css',
  './hourglass',
  './hourglass.css',
  './Hourglass/Hourglass.css',
  './dist/Hourglass/Hourglass.css',
  './menu-list',
  './menu-list/core',
  './menu-list.css',
  './MenuList/MenuList.css',
  './dist/MenuList/MenuList.css',
  './monitor',
  './monitor.css',
  './Monitor/Monitor.css',
  './dist/Monitor/Monitor.css',
  './number-input',
  './number-input/angular',
  './number-input/core',
  './number-input/dom',
  './number-input/solid',
  './number-input/svelte',
  './number-input/svelte/attachment',
  './number-input/vue',
  './number-input.css',
  './NumberInput/NumberInput.css',
  './dist/NumberInput/NumberInput.css',
  './presence-group',
  './presence-group/react',
  './presence-group/dom',
  './presence-group/angular',
  './presence-group/solid',
  './presence-group/svelte',
  './presence-group/vue',
  './presence-group.css',
  './PresenceGroup/PresenceGroup.css',
  './dist/PresenceGroup/PresenceGroup.css',
  './progress-bar',
  './progress-bar.css',
  './ProgressBar/ProgressBar.css',
  './dist/ProgressBar/ProgressBar.css',
  './radio',
  './radio.css',
  './Radio/Radio.css',
  './dist/Radio/Radio.css',
  './scrollview',
  './scrollview.css',
  './ScrollView/ScrollView.css',
  './dist/ScrollView/ScrollView.css',
  './select',
  './select/core',
  './select.css',
  './Select/Select.css',
  './dist/Select/Select.css',
  './separator',
  './separator.css',
  './Separator/Separator.css',
  './dist/Separator/Separator.css',
  './slider',
  './slider/core',
  './slider.css',
  './Slider/Slider.css',
  './dist/Slider/Slider.css',
  './table',
  './table/core',
  './table/server',
  './table.css',
  './Table/Table.css',
  './dist/Table/Table.css',
  './tabs',
  './tabs/angular',
  './tabs/core',
  './tabs/dom',
  './tabs/enhance',
  './tabs/server',
  './tabs/solid',
  './tabs/svelte',
  './tabs/svelte/attachment',
  './tabs/vue',
  './tabs/keyboard',
  './tabs.css',
  './text-input',
  './text-input.css',
  './TextInput/TextInput.css',
  './dist/TextInput/TextInput.css',
  './token-field',
  './token-field/react',
  './token-field/dom',
  './token-field/angular',
  './token-field/solid',
  './token-field/svelte',
  './token-field/vue',
  './token-field.css',
  './TokenField/TokenField.css',
  './dist/TokenField/TokenField.css',
  './toolbar',
  './toolbar.css',
  './Toolbar/Toolbar.css',
  './dist/Toolbar/Toolbar.css',
  './tooltip',
  './tooltip/core',
  './tooltip.css',
  './Tooltip/Tooltip.css',
  './dist/Tooltip/Tooltip.css',
  './tree-view',
  './tree-view/core',
  './tree-view.css',
  './TreeView/TreeView.css',
  './dist/TreeView/TreeView.css',
  './transfer-queue',
  './transfer-queue/core',
  './transfer-queue.css',
  './TransferQueue/TransferQueue.css',
  './dist/TransferQueue/TransferQueue.css',
  './version-compare',
  './version-compare/react',
  './version-compare/dom',
  './version-compare/angular',
  './version-compare/solid',
  './version-compare/svelte',
  './version-compare/vue',
  './version-compare.css',
  './VersionCompare/VersionCompare.css',
  './dist/VersionCompare/VersionCompare.css',
  './window',
  './window.css',
  './Window/Window.css',
  './dist/Window/Window.css',
  './themes',
  './themes/*.css',
  './themes/*.js',
  './themes/*',
  './dist/themes',
  './dist/themes/*.css',
  './dist/themes/*.js',
  './dist/themes/*',
  './fonts/*',
  './dist/fonts/*',
  './images/*',
  './dist/images/*',
  './package.json'
];

describe('standalone-controls inventory', () => {
  it('validates the checked-in inventory and keeps slugs alphabetically sorted', () => {
    expect(() => validateStandaloneControls()).not.toThrow();
    const slugs = STANDALONE_CONTROLS.map(control => control.slug);
    expect(slugs).toEqual([...slugs].sort((a, b) => a.localeCompare(b)));
  });

  it('keeps behavior entries independent and ships every adapter with its controls', () => {
    const adapters = ['angular', 'solid', 'svelte', 'vue'];
    for (const control of STANDALONE_CONTROLS) {
      const entries = control.extraEntries ?? [];
      const paths = entries.map(entry => entry.exportPath);
      // The package verifier imports and type-checks these without peers.
      const unchecked = entries
        .filter(entry => /\/(core|keyboard|dom)$/.test(entry.exportPath))
        .filter(entry => !entry.frameworkNeutral)
        .map(entry => entry.exportPath);
      expect(unchecked).toEqual([]);
      expect(paths).toContain(`./${control.slug}/dom`);
      for (const adapter of adapters) {
        expect(paths).toContain(`./${control.slug}/${adapter}`);
      }
    }
  });

  it('preserves all previously shipped package export subpaths', () => {
    const generated = buildPackageExports();
    const missing = SHIPPED_SUBPATHS.filter(subpath => !(subpath in generated));
    expect(missing).toEqual([]);
  });

  it('detects when a sync would remove existing package export subpaths', () => {
    const current = buildPackageExports();
    const withoutWindow = buildPackageExports(
      STANDALONE_CONTROLS.filter(control => control.slug !== 'window')
    );
    expect(findRemovedExportSubpaths(current, withoutWindow)).toEqual([
      './window',
      './window/react',
      './window/dom',
      './window/angular',
      './window/solid',
      './window/svelte',
      './window/vue',
      './window.css',
      './Window/Window.css',
      './dist/Window/Window.css'
    ]);
    expect(findRemovedExportSubpaths(current, current)).toEqual([]);
  });

  it('matches package.json exports exactly', () => {
    const packageJson = JSON.parse(
      readFileSync(resolve(rootDir, 'package.json'), 'utf8')
    ) as { exports: Record<string, unknown> };
    expect(packageJson.exports).toEqual(buildPackageExports());
  });

  it('resolves Vue select on Node before the browser import', () => {
    const target = buildPackageExports()['./select/vue'];
    expect(Object.keys(target ?? {})).toEqual(['types', 'node', 'import']);
    expect(target).toEqual({
      types: './dist/Select/vue.d.ts',
      node: './dist/Select/vueServer.js',
      import: './dist/Select/vue.js'
    });
  });

  it('points only to existing source and static CSS files', () => {
    const entries = getStandaloneViteEntries(
      resolve(rootDir, '../../internal/renderers')
    );
    for (const filePath of Object.values(entries)) {
      expect(existsSync(filePath), `Missing Vite entry ${filePath}`).toBe(true);
    }

    const cssCopies = getStandaloneCssCopies(
      resolve(rootDir, '../../internal/renderers')
    );
    expect(cssCopies.length).toBeGreaterThan(0);
    for (const { src } of cssCopies) {
      expect(existsSync(src), `Missing static CSS ${src}`).toBe(true);
    }
  });

  it('derives expected package exports for static and generated CSS controls', () => {
    const staticControl: StandaloneControl = {
      slug: 'scrollview',
      source: 'ScrollView/ScrollView.tsx',
      css: { kind: 'static', source: 'ScrollView/ScrollView.css' },
      components: ['ScrollView'],
      cssMarkers: ['.kit95-scrollview']
    };
    expect(getControlPackageExports(staticControl)).toEqual({
      './scrollview': {
        types: './dist/ScrollView/ScrollView.d.ts',
        import: './dist/ScrollView/ScrollView.js'
      },
      './scrollview/react': {
        types: './dist/ScrollView/ScrollView.d.ts',
        import: './dist/ScrollView/ScrollView.js'
      },
      './scrollview.css': './dist/ScrollView/ScrollView.css',
      './ScrollView/ScrollView.css': './dist/ScrollView/ScrollView.css',
      './dist/ScrollView/ScrollView.css': './dist/ScrollView/ScrollView.css'
    });

    const generatedControl: StandaloneControl = {
      slug: 'tabs',
      source: 'Tabs/Tabs.tsx',
      css: { kind: 'generated', distPath: 'dist/tabs.css' },
      extraEntries: [
        {
          exportPath: './tabs/keyboard',
          source: 'Tabs/keyboard.ts',
          frameworkNeutral: true
        }
      ],
      components: ['Tabs'],
      cssMarkers: ['.kit95-tab-body']
    };
    expect(getControlPackageExports(generatedControl)).toEqual({
      './tabs': {
        types: './dist/Tabs/Tabs.d.ts',
        import: './dist/Tabs/Tabs.js'
      },
      './tabs/react': {
        types: './dist/Tabs/Tabs.d.ts',
        import: './dist/Tabs/Tabs.js'
      },
      './tabs/keyboard': {
        types: './dist/Tabs/keyboard.d.ts',
        import: './dist/Tabs/keyboard.js'
      },
      './tabs.css': './dist/tabs.css'
    });
  });

  it('collects only static non-wildcard export targets', () => {
    const targets = collectStaticExportTargets(buildPackageExports());
    expect(targets.length).toBeGreaterThan(0);
    expect(
      targets.every(
        item => !item.subpath.includes('*') && !item.target.includes('*')
      )
    ).toBe(true);
    expect(
      targets.some(
        item =>
          item.subpath === './checkbox' &&
          item.condition === 'import' &&
          item.target === './dist/Checkbox/Checkbox.js'
      )
    ).toBe(true);
  });

  it('rejects unsorted, duplicate, or non-POSIX paths in inventory definitions', () => {
    const [anchor, appBar] = STANDALONE_CONTROLS;
    if (!anchor || !appBar) {
      throw new Error('Expected at least two standalone controls');
    }

    expect(() => validateStandaloneControls([appBar, anchor])).toThrow(
      /sorted alphabetically/
    );
    expect(() => validateStandaloneControls([anchor, anchor])).toThrow(
      /Duplicate standalone control slug/
    );
    expect(() =>
      validateStandaloneControls([
        {
          ...anchor,
          source: 'Anchor\\Anchor.tsx'
        }
      ])
    ).toThrow(/POSIX/);
    expect(() =>
      validateStandaloneControls([
        {
          ...anchor,
          slug: 'Anchor'
        }
      ])
    ).toThrow(/kebab-case/);
  });
});
