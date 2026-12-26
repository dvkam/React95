import { cpSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const rootDir = dirname(fileURLToPath(import.meta.url));
const themesDir = resolve(rootDir, 'src/common/themes');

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
      const buttonDest = resolve(rootDir, 'dist/Button');
      const checkboxDest = resolve(rootDir, 'dist/Checkbox');
      const numberInputDest = resolve(rootDir, 'dist/NumberInput');
      mkdirSync(fontsDest, { recursive: true });
      mkdirSync(imagesDest, { recursive: true });
      mkdirSync(buttonDest, { recursive: true });
      mkdirSync(checkboxDest, { recursive: true });
      mkdirSync(numberInputDest, { recursive: true });
      cpSync(resolve(rootDir, 'src/assets/fonts/dist'), fontsDest, {
        recursive: true
      });
      cpSync(resolve(rootDir, 'src/assets/images'), imagesDest, {
        recursive: true
      });
      cpSync(
        resolve(rootDir, 'src/Button/Button.css'),
        resolve(buttonDest, 'Button.css')
      );
      cpSync(
        resolve(rootDir, 'src/Checkbox/Checkbox.css'),
        resolve(checkboxDest, 'Checkbox.css')
      );
      cpSync(
        resolve(rootDir, 'src/NumberInput/NumberInput.css'),
        resolve(numberInputDest, 'NumberInput.css')
      );
    }
  };
}

export default defineConfig({
  plugins: [copyStaticAssets()],
  build: {
    target: 'es2026',
    sourcemap: true,
    minify: false,
    lib: {
      entry: {
        index: resolve(rootDir, 'src/index.ts'),
        'Button/Button': resolve(rootDir, 'src/Button/Button.tsx'),
        'NumberInput/NumberInput': resolve(
          rootDir,
          'src/NumberInput/NumberInput.tsx'
        ),
        ...themeEntries
      },
      formats: ['es']
    },
    rolldownOptions: {
      external: id =>
        !id.startsWith('.') && !id.startsWith('/') && !id.startsWith('\0'),
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: chunkInfo =>
          chunkInfo.name.startsWith('common/themes/')
            ? `${chunkInfo.name.slice('common/'.length)}.js`
            : '[name].js'
      }
    }
  }
});
