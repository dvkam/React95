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
      if (!id.endsWith('.css?raw')) {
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
      const numberInputDest = resolve(rootDir, 'dist/NumberInput');
      const fontsDest = resolve(rootDir, 'dist/fonts');
      const imagesDest = resolve(rootDir, 'dist/images');
      const anchorDest = resolve(rootDir, 'dist/Anchor');
      const buttonDest = resolve(rootDir, 'dist/Button');
      const windowDest = resolve(rootDir, 'dist/Window');
      const checkboxDest = resolve(rootDir, 'dist/Checkbox');
      const groupBoxDest = resolve(rootDir, 'dist/GroupBox');
      const scrollViewDest = resolve(rootDir, 'dist/ScrollView');
      mkdirSync(numberInputDest, { recursive: true });
      mkdirSync(fontsDest, { recursive: true });
      mkdirSync(imagesDest, { recursive: true });
      mkdirSync(anchorDest, { recursive: true });
      mkdirSync(buttonDest, { recursive: true });
      mkdirSync(windowDest, { recursive: true });
      mkdirSync(checkboxDest, { recursive: true });
      mkdirSync(groupBoxDest, { recursive: true });
      mkdirSync(scrollViewDest, { recursive: true });
      cpSync(
        resolve(rootDir, 'src/NumberInput/NumberInput.css'),
        resolve(numberInputDest, 'NumberInput.css')
      );
      cpSync(resolve(rootDir, 'src/assets/fonts/dist'), fontsDest, {
        recursive: true
      });
      cpSync(resolve(rootDir, 'src/assets/images'), imagesDest, {
        recursive: true
      });
      cpSync(
        resolve(rootDir, 'src/Anchor/Anchor.css'),
        resolve(anchorDest, 'Anchor.css')
      );
      cpSync(
        resolve(rootDir, 'src/Button/Button.css'),
        resolve(buttonDest, 'Button.css')
      );
      cpSync(
        resolve(rootDir, 'src/Window/Window.css'),
        resolve(windowDest, 'Window.css')
      );
      cpSync(
        resolve(rootDir, 'src/Checkbox/Checkbox.css'),
        resolve(checkboxDest, 'Checkbox.css')
      );
      cpSync(
        resolve(rootDir, 'src/GroupBox/GroupBox.css'),
        resolve(groupBoxDest, 'GroupBox.css')
      );
      cpSync(
        resolve(rootDir, 'src/ScrollView/ScrollView.css'),
        resolve(scrollViewDest, 'ScrollView.css')
      );
    }
  };
}

export default defineConfig({
  plugins: [minifyRawCss(), copyStaticAssets()],
  build: {
    target: 'es2026',
    sourcemap: true,
    minify: false,
    lib: {
      entry: {
        index: resolve(rootDir, 'src/index.ts'),
        'NumberInput/NumberInput': resolve(
          rootDir,
          'src/NumberInput/NumberInput.tsx'
        ),
        'Button/Button': resolve(rootDir, 'src/Button/Button.tsx'),
        'Window/Window': resolve(rootDir, 'src/Window/Window.tsx'),
        ...themeEntries
      },
      formats: ['es']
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
