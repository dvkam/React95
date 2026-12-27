import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  closeSync,
  existsSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, relative, resolve } from 'node:path';

const MAX_WARNINGS = 15;
const TEMP_FILE_PREFIX = '.__oxlint_sfc_';
const TEMP_FILE_IGNORE_GLOB = `**/${TEMP_FILE_PREFIX}*.ts`;

const IGNORED_DIRS = new Set([
  '.angular',
  '.git',
  'coverage',
  'dist',
  'node_modules',
  'playground-dist',
  'storybook'
]);

const SCRIPT_BLOCK_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const SUMMARY_RE = /Found\s+(\d+)\s+warnings?\s+and\s+(\d+)\s+errors?\./g;

function resolveOxlintBin() {
  const require = createRequire(import.meta.url);
  const pkgPath = require.resolve('oxlint/package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const binRel = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.oxlint;
  if (!binRel) {
    throw new Error('Could not resolve oxlint binary from oxlint/package.json');
  }
  return resolve(dirname(pkgPath), binRel);
}

function collectSfcFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        collectSfcFiles(join(dir, entry.name), out);
      }
      continue;
    }
    if (entry.name.endsWith('.vue') || entry.name.endsWith('.svelte')) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

function extractTsScriptBlocks(source) {
  const blocks = [];
  for (const match of source.matchAll(SCRIPT_BLOCK_RE)) {
    const attrs = match[1] ?? '';
    const body = match[2] ?? '';
    if (!/\blang\s*=\s*["']ts["']/i.test(attrs)) {
      continue;
    }
    const openTagEnd = (match.index ?? 0) + match[0].indexOf('>') + 1;
    const lineOffset = source.slice(0, openTagEnd).split(/\r?\n/).length - 1;
    blocks.push({
      content: '\n'.repeat(lineOffset) + body
    });
  }
  return blocks;
}

function createExclusiveTempFile(dir, base, index, content) {
  for (let attempt = 0; attempt < 16; attempt++) {
    const token = randomBytes(8).toString('hex');
    const tempName = `${TEMP_FILE_PREFIX}${process.pid}_${token}_${index}_${base}.ts`;
    const tempPath = join(dir, tempName);
    try {
      const fd = openSync(tempPath, 'wx');
      try {
        writeFileSync(fd, content, 'utf8');
      } finally {
        closeSync(fd);
      }
      return tempPath;
    } catch (error) {
      if (error && typeof error === 'object' && error.code === 'EEXIST') {
        continue;
      }
      throw error;
    }
  }
  throw new Error(`Could not allocate unique temp file in ${dir}`);
}

function parseCounts(output) {
  let warnings = 0;
  let errors = 0;
  let matched = false;
  for (const match of output.matchAll(SUMMARY_RE)) {
    warnings = Number(match[1]);
    errors = Number(match[2]);
    matched = true;
  }
  return { warnings, errors, matched };
}

function hasFormatArg(args) {
  return args.some(
    arg =>
      arg === '-f' ||
      arg === '--format' ||
      arg.startsWith('--format=') ||
      arg.startsWith('-f=')
  );
}

const rootDir = process.cwd();
const oxlintBin = resolveOxlintBin();
const extraArgs = process.argv.slice(2);
const formatArgs = hasFormatArg(extraArgs) ? [] : ['-f', 'default'];

const step1 = spawnSync(
  process.execPath,
  [
    oxlintBin,
    ...formatArgs,
    `--max-warnings=${MAX_WARNINGS}`,
    '--ignore-pattern',
    TEMP_FILE_IGNORE_GLOB,
    ...extraArgs
  ],
  { encoding: 'utf8' }
);

if (step1.stdout) {
  process.stdout.write(step1.stdout);
}
if (step1.stderr) {
  process.stderr.write(step1.stderr);
}

const step1Counts = parseCounts(`${step1.stdout}\n${step1.stderr}`);
const remainingWarnings = Math.max(0, MAX_WARNINGS - step1Counts.warnings);

const sfcFiles = collectSfcFiles(rootDir);
const tempMappings = [];
const createdTempPaths = [];

function cleanupTempFiles() {
  while (createdTempPaths.length > 0) {
    const tempPath = createdTempPaths.pop();
    if (tempPath && existsSync(tempPath)) {
      rmSync(tempPath, { force: true });
    }
  }
}

const onSignal = signal => {
  cleanupTempFiles();
  process.exit(signal === 'SIGINT' ? 130 : 143);
};

process.once('SIGINT', onSignal);
process.once('SIGTERM', onSignal);

try {
  for (const sfcFile of sfcFiles) {
    const source = readFileSync(sfcFile, 'utf8');
    const blocks = extractTsScriptBlocks(source);
    blocks.forEach((block, index) => {
      const tempPath = createExclusiveTempFile(
        dirname(sfcFile),
        basename(sfcFile),
        index,
        block.content
      );
      createdTempPaths.push(tempPath);
      const tempRel = relative(rootDir, tempPath);
      const origRel = relative(rootDir, sfcFile);
      tempMappings.push({
        tempPath,
        tempRel,
        tempRelPosix: tempRel.replaceAll('\\', '/'),
        origRel,
        origRelPosix: origRel.replaceAll('\\', '/')
      });
    });
  }

  let step2Status = 0;
  let step2Counts = { warnings: 0, errors: 0, matched: true };

  if (tempMappings.length > 0) {
    const step2 = spawnSync(
      process.execPath,
      [
        oxlintBin,
        ...formatArgs,
        `--max-warnings=${remainingWarnings}`,
        '-A',
        'no-unused-vars',
        '-A',
        'prefer-const',
        '-A',
        'react/rules-of-hooks',
        ...extraArgs,
        ...tempMappings.map(m => m.tempRel)
      ],
      { encoding: 'utf8' }
    );

    const rewrite = text => {
      let out = text;
      for (const m of tempMappings) {
        out = out
          .replaceAll(m.tempPath, m.origRel)
          .replaceAll(m.tempRel, m.origRel)
          .replaceAll(m.tempRelPosix, m.origRelPosix);
      }
      return out;
    };

    if (step2.stdout) {
      process.stdout.write(rewrite(step2.stdout));
    }
    if (step2.stderr) {
      process.stderr.write(rewrite(step2.stderr));
    }

    step2Status = step2.status ?? 1;
    step2Counts = parseCounts(`${step2.stdout}\n${step2.stderr}`);
  }

  const totalWarnings = step1Counts.warnings + step2Counts.warnings;
  const totalErrors = step1Counts.errors + step2Counts.errors;

  if (totalWarnings > MAX_WARNINGS && totalErrors === 0) {
    process.stderr.write(
      `Lint failed: ${totalWarnings} total warnings across regular and SFC files exceeds maximum of ${MAX_WARNINGS}.\n`
    );
  }

  const failed =
    (step1.status ?? 1) !== 0 ||
    step2Status !== 0 ||
    totalErrors > 0 ||
    totalWarnings > MAX_WARNINGS;

  process.exitCode = failed ? 1 : 0;
} finally {
  process.off('SIGINT', onSignal);
  process.off('SIGTERM', onSignal);
  cleanupTempFiles();
}
