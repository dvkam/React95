import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import react from '@vitejs/plugin-react';
import { defineConfig, normalizePath, runnerImport } from 'vite';

const playgroundDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(playgroundDir, '..');

// Share token names across themes and keep each distinct color once per theme.
const themeIndex = normalizePath(
  path.resolve(repoRoot, 'packages/kit95/src/common/themes/index.ts')
);
const compactThemes = {
  name: 'playground-theme-table',
  apply: 'build',
  async load(id) {
    if (normalizePath(id) !== themeIndex) return null;
    const {
      module: { default: themes },
      dependencies
    } = await runnerImport(id);
    for (const file of dependencies) this.addWatchFile(file);

    // coldGray and lilacRoseDark also publish a background property.
    const tokenSets = [];
    const rows = Object.entries(themes).map(([name, theme]) => {
      const tokens = Object.keys(theme);
      let tokenSet = tokenSets.findIndex(keys =>
        isDeepStrictEqual(keys, tokens)
      );
      if (tokenSet === -1) {
        tokenSet = tokenSets.length;
        tokenSets.push(tokens);
      }
      const colors = Object.values(theme);
      const palette = [...new Set(colors)];
      return [
        name,
        tokenSet,
        palette,
        colors.map(color => palette.indexOf(color))
      ];
    });

    return `
      const tokenSets = ${JSON.stringify(tokenSets)};
      const rows = ${JSON.stringify(rows)};
      export default Object.fromEntries(rows.map(([name, tokenSet, palette, indices]) => [
        name, Object.fromEntries(tokenSets[tokenSet].map((token, i) => [token, palette[indices[i]]]))
      ]));
    `;
  }
};

export default defineConfig({
  root: playgroundDir,
  plugins: [
    react(),
    compactThemes,
    {
      name: 'kit95-license',
      apply: 'build',
      buildStart() {
        this.emitFile({
          type: 'asset',
          fileName: 'KIT95-LICENSE.txt',
          source: readFileSync(path.join(repoRoot, 'LICENSE'), 'utf8')
        });
      }
    }
  ],
  resolve: {
    alias: {
      kit95: path.resolve(repoRoot, 'packages/kit95/src/index.ts')
    }
  },
  server: {
    port: 5173,
    fs: {
      allow: [repoRoot]
    }
  },
  build: {
    outDir: path.resolve(repoRoot, 'playground-dist'),
    license: { fileName: 'LICENSES.md' },
    emptyOutDir: true
  }
});
