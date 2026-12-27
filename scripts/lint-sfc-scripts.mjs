import { spawnSync } from 'node:child_process';
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';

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
    const lineOffset = source.slice(0, openTagEnd).split('\n').length - 1;
    blocks.push({
      content: '\n'.repeat(lineOffset) + body
    });
  }
  return blocks;
}

const rootDir = process.cwd();
const sfcFiles = collectSfcFiles(rootDir);
const tempMappings = [];

try {
  for (const sfcFile of sfcFiles) {
    const source = readFileSync(sfcFile, 'utf8');
    const blocks = extractTsScriptBlocks(source);
    blocks.forEach((block, index) => {
      const tempName = `.__oxlint_sfc_${basename(sfcFile)}_${index}.ts`;
      const tempPath = join(dirname(sfcFile), tempName);
      writeFileSync(tempPath, block.content, 'utf8');
      tempMappings.push({
        tempPath,
        tempRel: relative(rootDir, tempPath),
        origRel: relative(rootDir, sfcFile)
      });
    });
  }

  if (tempMappings.length === 0) {
    process.exitCode = 0;
  } else {
    const extraArgs = process.argv.slice(2);
    const result = spawnSync(
      'pnpm',
      [
        'exec',
        'oxlint',
        '--max-warnings=15',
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
      for (const { tempRel, origRel } of tempMappings) {
        out = out.replaceAll(tempRel, origRel);
      }
      return out;
    };

    if (result.stdout) {
      process.stdout.write(rewrite(result.stdout));
    }
    if (result.stderr) {
      process.stderr.write(rewrite(result.stderr));
    }
    process.exitCode = result.status ?? 1;
  }
} finally {
  for (const { tempPath } of tempMappings) {
    if (existsSync(tempPath)) {
      rmSync(tempPath, { force: true });
    }
  }
}
