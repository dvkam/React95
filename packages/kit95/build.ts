import { cpSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';

import { defineConfig, type Plugin } from 'vite';

import {
  getStandaloneCssCopies,
  getStandaloneViteEntries,
  validateStandaloneControls
} from '../../scripts/standalone-controls.ts';

export function kitConfig(rootDir: string) {
  const themesDir = resolve(rootDir, 'src/common/themes');

  validateStandaloneControls();

  const standaloneEntries = getStandaloneViteEntries(rootDir);
  // Bundle the shared track into slider.css so it still loads in one request.
  // VersionCompare imports the track without vertical sliders, marks or ticks.
  const sliderCss = resolve(rootDir, 'src/Slider/Slider.css');
  // Embedded buttons only use the default variant. Keep the public stylesheet
  // self-contained for pages that also use raised, flat, thin or menu buttons.
  const buttonCss = resolve(rootDir, 'src/Button/Button.css');
  const standaloneCssCopies = getStandaloneCssCopies(rootDir).filter(
    ({ src }) => src !== sliderCss && src !== buttonCss
  );
  const themeEntries = Object.fromEntries(
    readdirSync(themesDir)
      .filter(
        file =>
          file.endsWith('.ts') &&
          !file.includes('.spec.') &&
          file !== 'types.ts' &&
          statSync(resolve(themesDir, file)).size > 0
      )
      .map(file => {
        const name = file.slice(0, -3);
        return [`themes/${name}`, resolve(themesDir, file)];
      })
  );

  function copyStaticAssets(): Plugin {
    return {
      name: 'copy-static-assets',
      closeBundle() {
        const fontsDest = resolve(rootDir, 'dist/fonts');
        const imagesDest = resolve(rootDir, 'dist/images');
        mkdirSync(fontsDest, { recursive: true });
        mkdirSync(imagesDest, { recursive: true });
        cpSync(resolve(rootDir, 'src/assets/fonts/dist'), fontsDest, {
          recursive: true
        });
        cpSync(resolve(rootDir, 'src/assets/images'), imagesDest, {
          recursive: true
        });
        cpSync(
          resolve(rootDir, 'src/common/styles.css'),
          resolve(rootDir, 'dist/common.css')
        );
        for (const { src, dest } of standaloneCssCopies) {
          mkdirSync(dirname(dest), { recursive: true });
          cpSync(src, dest);
        }
      }
    };
  }

  return defineConfig({
    root: rootDir,
    plugins: [copyStaticAssets()],
    build: {
      target: 'es2026',
      cssCodeSplit: true,
      cssMinify: 'lightningcss',
      sourcemap: true,
      minify: 'oxc',
      lib: {
        entry: {
          index: resolve(rootDir, 'src/index.ts'),
          react: resolve(rootDir, 'src/react.ts'),
          server: resolve(rootDir, 'src/server.ts'),
          hydrate: resolve(rootDir, 'src/hydrate.ts'),
          'hydrate/angular': resolve(rootDir, 'src/hydrate/angular.ts'),
          'hydrate/solid': resolve(rootDir, 'src/hydrate/solid.ts'),
          'hydrate/svelte': resolve(rootDir, 'src/hydrate/svelte.ts'),
          'hydrate/vue': resolve(rootDir, 'src/hydrate/vue.ts'),
          'fields/server': resolve(rootDir, 'src/fields/server.ts'),
          controls: resolve(rootDir, 'src/controls.css'),
          'Button/Button.css': buttonCss,
          'Button/Default.css': resolve(rootDir, 'src/Button/Default.css'),
          'DatePicker/Field.css': resolve(rootDir, 'src/DatePicker/Field.css'),
          'Slider/Slider.css': sliderCss,
          'Slider/Track.css': resolve(rootDir, 'src/Slider/Track.css'),
          ...standaloneEntries,
          ...themeEntries
        },
        formats: ['es']
      },
      rolldownOptions: {
        external: id =>
          !id.startsWith('.') && !isAbsolute(id) && !id.startsWith('\0'),
        output: {
          preserveModules: true,
          minify: true,
          preserveModulesRoot: resolve(rootDir, 'src'),
          entryFileNames: chunkInfo => {
            const normalizedName = chunkInfo.name.replaceAll('\\', '/');
            return normalizedName.startsWith('common/themes/')
              ? `${normalizedName.slice('common/'.length)}.js`
              : '[name].js';
          }
        }
      }
    }
  });
}
