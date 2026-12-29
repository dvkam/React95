import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import styleReset from '../packages/kit95/dist/common/styleReset.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(currentDir, '../packages/kit95');
const themesDistDir = path.join(rootDir, 'dist', 'themes');

const { default: themes } = await import(
  pathToFileURL(path.join(themesDistDir, 'index.js')).href
);

const { themeToCss, themesToCss } = await import(
  pathToFileURL(path.join(themesDistDir, 'css.js')).href
);

const tabsCss = await Promise.all(
  ['Tabs', 'Surface', 'TabBody', 'Tab'].map(file =>
    readFile(path.join(rootDir, 'src', 'Tabs', file + '.css'), 'utf8')
  )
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
  writeFile(path.join(rootDir, 'dist', 'tabs.css'), tabsCss.join('\n'), 'utf8'),
  ...themeEntries.map(async ([name, theme]) =>
    writeFile(
      path.join(themesDistDir, `${name}.css`),
      themeToCss(theme),
      'utf8'
    )
  ),
  writeFile(path.join(themesDistDir, 'all.css'), themesToCss(themes), 'utf8')
]);
