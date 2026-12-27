import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { removeDir } from './portable.mjs';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
removeDir(resolve(rootDir, 'dist'));
