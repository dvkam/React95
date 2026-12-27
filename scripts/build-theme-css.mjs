import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import styleReset from '../dist/common/styleReset.js';
import { tabsStyles } from '../dist/Tabs/styles.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(currentDir, '..');
const themesDistDir = path.join(rootDir, 'dist', 'themes');

const { default: themes } = await import(
  pathToFileURL(path.join(themesDistDir, 'index.js')).href
);

const { themeToCss, themesToCss } = await import(
  pathToFileURL(path.join(themesDistDir, 'css.js')).href
);

const themeEntries = Object.entries(themes).sort(([a], [b]) =>
  a.localeCompare(b)
);

await Promise.all([
  writeFile(
    path.join(rootDir, 'dist', 'reset.css'),
    `${styleReset.trim()}\n`,
    'utf8'
  ),
  writeFile(path.join(rootDir, 'dist', 'tabs.css'), tabsStyles.all, 'utf8'),
  ...themeEntries.map(async ([name, theme]) =>
    writeFile(
      path.join(themesDistDir, `${name}.css`),
      themeToCss(theme),
      'utf8'
    )
  ),
  writeFile(path.join(themesDistDir, 'all.css'), themesToCss(themes), 'utf8')
]);
