import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildPackageExports,
  findRemovedExportSubpaths,
  validateStandaloneControls
} from './standalone-controls.ts';

const rootDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../packages/kit95'
);
const packageJsonPath = resolve(rootDir, 'package.json');
const checkOnly = process.argv.includes('--check');
const allowRemovals = process.argv.includes('--allow-removals');

validateStandaloneControls();

const rawPackageJson = readFileSync(packageJsonPath, 'utf8');
const packageJson = JSON.parse(rawPackageJson);
const currentExports = packageJson.exports ?? {};
const expectedExports = buildPackageExports();
const removedSubpaths = findRemovedExportSubpaths(
  currentExports,
  expectedExports
);

if (removedSubpaths.length > 0 && !allowRemovals) {
  console.error(
    `Refusing to remove existing package.json export subpaths: ${removedSubpaths.join(', ')}.\nAdd them to scripts/standalone-controls.ts or pass --allow-removals if removal is intentional.`
  );
  process.exit(1);
}

const currentJson = JSON.stringify(currentExports, null, 2);
const expectedJson = JSON.stringify(expectedExports, null, 2);

if (currentJson === expectedJson) {
  console.log('package.json exports match scripts/standalone-controls.ts');
  process.exit(0);
}

if (checkOnly) {
  console.error(
    'package.json exports are out of sync with scripts/standalone-controls.ts.\nRun "pnpm run sync:exports" to update them.'
  );
  process.exit(1);
}

const updatedPackageJson = {
  ...packageJson,
  exports: expectedExports
};
writeFileSync(
  packageJsonPath,
  `${JSON.stringify(updatedPackageJson, null, 2)}\n`,
  'utf8'
);
console.log('Updated package.json exports from scripts/standalone-controls.ts');
