import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { execNodeCli, resolvePackageBin } from './portable.mjs';

const rootDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../packages/kit95'
);
const tscBin = resolvePackageBin('typescript', 'tsc');

execNodeCli(tscBin, ['-p', 'tsconfig.build.index.json'], {
  cwd: rootDir,
  stdio: 'inherit'
});
execNodeCli(tscBin, ['-p', 'tsconfig.build.themes.json'], {
  cwd: rootDir,
  stdio: 'inherit'
});

function resolveDtsSpecifier(fileDir, specifier) {
  if (!specifier.startsWith('.') || /\.(?:[cm]?js|json)$/.test(specifier)) {
    return specifier;
  }
  if (existsSync(resolve(fileDir, `${specifier}.d.ts`))) {
    return `${specifier}.js`;
  }
  if (existsSync(resolve(fileDir, specifier, 'index.d.ts'))) {
    return `${specifier.replace(/\/$/, '')}/index.js`;
  }
  return specifier;
}

function rewriteRelativeSpecifiers(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteRelativeSpecifiers(fullPath);
      continue;
    }
    if (!entry.name.endsWith('.d.ts')) {
      continue;
    }
    const original = readFileSync(fullPath, 'utf8');
    const updated = original
      .replace(
        /(\b(?:from|import)\s*['"])(\.[^'"]+)(['"])/g,
        (_match, prefix, specifier, suffix) =>
          `${prefix}${resolveDtsSpecifier(dir, specifier)}${suffix}`
      )
      .replace(
        /(\bimport\s*\(\s*['"])(\.[^'"]+)(['"]\s*\))/g,
        (_match, prefix, specifier, suffix) =>
          `${prefix}${resolveDtsSpecifier(dir, specifier)}${suffix}`
      );
    if (updated !== original) {
      writeFileSync(fullPath, updated, 'utf8');
    }
  }
}

rewriteRelativeSpecifiers(resolve(rootDir, 'dist'));
