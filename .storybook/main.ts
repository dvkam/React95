import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/react-vite';
import { runnerImport } from 'vite';

import { themesToCss } from '../packages/kit95/src/common/themes/css.ts';

const currentDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(currentDir, '..');

// Resolve the theme modules with Vite before Storybook builds either document.
const themeStyles = runnerImport<
  typeof import('../packages/kit95/src/common/themes')
>(resolve(rootDir, 'packages/kit95/src/common/themes/index.ts'), {
  configFile: false
}).then(({ module }) => `<style>${themesToCss(module.default)}</style>`);
const withThemes = async (head: string) => head + (await themeStyles);

const storybookConfig: StorybookConfig = {
  stories: ['../docs/**/*.mdx', '../internal/renderers/src/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs'],
  framework: {
    name: '@storybook/react-vite',
    options: {}
  },
  previewHead: withThemes,
  managerHead: withThemes,
  staticDirs: ['./public'],
  storySorts: [
    {
      order: [
        'Docs',
        [
          'Welcome to Kit95',
          'Getting Started',
          'Contributing',
          'Submit your Project'
        ],
        'Controls',
        'Environment',
        'Layout',
        'Typography',
        'Other'
      ]
    }
  ],
  typescript: {
    reactDocgen: 'react-docgen'
  },
  viteFinal: config => {
    const existingAliases = config.resolve?.alias;
    const kit95Entry = resolve(rootDir, 'packages/kit95/src/index.ts');

    const alias = Array.isArray(existingAliases)
      ? [
          ...(existingAliases as ReadonlyArray<{
            find: string | RegExp;
            replacement: string;
          }>),
          { find: 'kit95', replacement: kit95Entry }
        ]
      : {
          ...(existingAliases && !Array.isArray(existingAliases)
            ? (existingAliases as Record<string, string>)
            : {}),
          kit95: kit95Entry
        };

    const plugins = (config.plugins ?? []).filter(plugin => {
      if (!plugin || Array.isArray(plugin)) {
        return true;
      }
      return 'name' in plugin ? plugin.name !== 'copy-static-assets' : true;
    });

    const nextBuild = config.build ? { ...config.build } : undefined;
    if (nextBuild?.rolldownOptions) {
      const {
        external: _external,
        output: _output,
        ...restRolldown
      } = nextBuild.rolldownOptions;
      nextBuild.rolldownOptions = restRolldown;
    }

    return {
      ...config,
      plugins,
      resolve: {
        ...config.resolve,
        alias
      },
      ...(nextBuild ? { build: nextBuild } : {})
    };
  }
};

export default storybookConfig;
