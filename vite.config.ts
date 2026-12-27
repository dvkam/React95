import {
  cpSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig, type Plugin } from 'vite';

import {
  getStandaloneCssCopies,
  getStandaloneViteEntries,
  validateStandaloneControls
} from './scripts/standalone-controls.ts';

const rootDir = dirname(fileURLToPath(import.meta.url));
const themesDir = resolve(rootDir, 'src/common/themes');

const requireFromSelf = createRequire(import.meta.url);
const requireFromVite = createRequire(requireFromSelf.resolve('vite'));
const lightningcss = requireFromVite('lightningcss') as {
  transform: (options: {
    filename: string;
    code: Uint8Array;
    minify: boolean;
  }) => { code: Uint8Array };
};

function minifyRawCss(): Plugin {
  return {
    name: 'minify-raw-css',
    enforce: 'pre',
    apply: 'build',
    load(id) {
      if (!id.endsWith('.css?raw') || id.endsWith('/reset.css?raw')) {
        return null;
      }
      const filePath = id.slice(0, -4);
      const minified = Buffer.from(
        lightningcss.transform({
          filename: filePath,
          code: readFileSync(filePath),
          minify: true
        }).code
      ).toString('utf8');
      return `export default ${JSON.stringify(minified)};`;
    }
  };
}

validateStandaloneControls();

const standaloneEntries = getStandaloneViteEntries(rootDir);
const standaloneCssCopies = getStandaloneCssCopies(rootDir);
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

export default defineConfig({
  plugins: [minifyRawCss(), copyStaticAssets()],
  build: {
    target: 'es2026',
    cssCodeSplit: true,
    cssMinify: 'lightningcss',
    sourcemap: true,
    minify: false,
    lib: {
      entry: {
        index: resolve(rootDir, 'src/index.ts'),
        react: resolve(rootDir, 'src/react.ts'),
        controls: resolve(rootDir, 'src/controls.css'),
        ...standaloneEntries,
        ...themeEntries
      },
      formats: ['es'],
      cssFileName: 'controls'
    },
    rolldownOptions: {
      external: id =>
        !id.startsWith('.') && !isAbsolute(id) && !id.startsWith('\0'),
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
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
