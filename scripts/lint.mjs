import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  closeSync,
  existsSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, relative, resolve } from 'node:path';

const DEFAULT_MAX_WARNINGS = 15;
const TEMP_FILE_PREFIX = '.__oxlint_sfc_';
const TEMP_FILE_IGNORE_GLOB = `**/${TEMP_FILE_PREFIX}*.{ts,tsx}`;

const IGNORED_DIRS = new Set([
  '.angular',
  '.git',
  'coverage',
  'dist',
  'node_modules',
  'playground-dist',
  'storybook'
]);

const VALUE_FLAGS = new Set([
  '-A',
  '--allow',
  '-W',
  '--warn',
  '-D',
  '--deny',
  '-c',
  '--config',
  '--tsconfig',
  '--ignore-path',
  '--ignore-pattern',
  '--threads'
]);

const FIX_FLAGS = new Set(['--fix', '--fix-suggestions', '--fix-dangerously']);

const SCRIPT_TS_LANGS = new Set(['ts', 'tsx']);

function loadFrameworkParsers() {
  const reqRoot = createRequire(import.meta.url);
  const reqVue = createRequire(reqRoot.resolve('vue/package.json'));
  const { parse: parseVue } = reqVue('@vue/compiler-sfc');
  const { parse: parseSvelte } = reqRoot('svelte/compiler');
  return { parseVue, parseSvelte };
}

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

function parseCliArgs(argv) {
  let outputFormat = 'default';
  let maxWarnings = DEFAULT_MAX_WARNINGS;
  let quiet = false;
  const sharedFlags = [];
  const step1OnlyFlags = [];
  const targets = [];
  let afterDoubleDash = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (afterDoubleDash) {
      targets.push(arg);
      continue;
    }
    if (arg === '--') {
      afterDoubleDash = true;
      continue;
    }
    if (arg === '--quiet' || arg === '-q') {
      quiet = true;
      continue;
    }
    if (arg === '-f' || arg === '--format') {
      const next = argv[i + 1];
      if (next !== undefined) {
        outputFormat = next;
        i++;
      }
      continue;
    }
    if (arg.startsWith('--format=')) {
      outputFormat = arg.slice('--format='.length);
      continue;
    }
    if (arg.startsWith('-f=')) {
      outputFormat = arg.slice('-f='.length);
      continue;
    }
    if (arg === '--max-warnings') {
      const next = argv[i + 1];
      if (next !== undefined) {
        maxWarnings = Number(next);
        i++;
      }
      continue;
    }
    if (arg.startsWith('--max-warnings=')) {
      maxWarnings = Number(arg.slice('--max-warnings='.length));
      continue;
    }
    if (FIX_FLAGS.has(arg)) {
      step1OnlyFlags.push(arg);
      continue;
    }
    if (VALUE_FLAGS.has(arg)) {
      sharedFlags.push(arg);
      const next = argv[i + 1];
      if (next !== undefined) {
        sharedFlags.push(next);
        i++;
      }
      continue;
    }
    if (arg.startsWith('-')) {
      sharedFlags.push(arg);
      continue;
    }
    targets.push(arg);
  }

  return {
    outputFormat,
    maxWarnings,
    quiet,
    sharedFlags,
    step1OnlyFlags,
    targets
  };
}

function isSfcFile(filePath) {
  return filePath.endsWith('.vue') || filePath.endsWith('.svelte');
}

function collectSfcFilesFromDir(dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        collectSfcFilesFromDir(join(dir, entry.name), out);
      }
      continue;
    }
    if (isSfcFile(entry.name)) {
      out.push(join(dir, entry.name));
    }
  }
}

function collectSfcFiles(rootDir, targets) {
  const out = [];
  if (targets.length === 0) {
    collectSfcFilesFromDir(rootDir, out);
    return out;
  }
  const seen = new Set();
  for (const target of targets) {
    const absPath = resolve(rootDir, target);
    if (!existsSync(absPath)) {
      continue;
    }
    const stat = statSync(absPath);
    if (stat.isDirectory()) {
      collectSfcFilesFromDir(absPath, out);
    } else if (stat.isFile() && isSfcFile(absPath) && !seen.has(absPath)) {
      seen.add(absPath);
      out.push(absPath);
    }
  }
  return out;
}

function padToOffset(source, startOffset, body) {
  const prefix = source.slice(0, startOffset).replace(/[^\r\n]/g, ' ');
  return prefix + body;
}

function getSvelteScriptLang(scriptNode) {
  const attrs = Array.isArray(scriptNode.attributes)
    ? scriptNode.attributes
    : [];
  for (const attr of attrs) {
    if (attr.type !== 'Attribute' || attr.name !== 'lang') {
      continue;
    }
    if (Array.isArray(attr.value)) {
      const text = attr.value
        .filter(part => part.type === 'Text')
        .map(part => String(part.data ?? part.raw ?? ''))
        .join('')
        .trim()
        .toLowerCase();
      return text;
    }
    if (
      attr.value &&
      typeof attr.value === 'object' &&
      attr.value.type === 'Text'
    ) {
      return String(attr.value.data ?? attr.value.raw ?? '')
        .trim()
        .toLowerCase();
    }
  }
  return '';
}

function extractTsScriptBlocks(filePath, source, parsers) {
  const blocks = [];

  if (filePath.endsWith('.vue')) {
    const { descriptor } = parsers.parseVue(source, { filename: filePath });
    for (const block of [descriptor.script, descriptor.scriptSetup]) {
      if (!block) {
        continue;
      }
      const ext = String(block.lang ?? '')
        .trim()
        .toLowerCase();
      if (!SCRIPT_TS_LANGS.has(ext) || !block.content.trim()) {
        continue;
      }
      blocks.push({
        content: padToOffset(source, block.loc.start.offset, block.content),
        ext
      });
    }
    return blocks;
  }

  if (filePath.endsWith('.svelte')) {
    const ast = parsers.parseSvelte(source, {
      filename: filePath,
      modern: true
    });
    for (const scriptNode of [ast.module, ast.instance]) {
      if (!scriptNode?.content) {
        continue;
      }
      const ext = getSvelteScriptLang(scriptNode);
      if (!SCRIPT_TS_LANGS.has(ext)) {
        continue;
      }
      const start = scriptNode.content.start;
      const end = scriptNode.content.end;
      const body = source.slice(start, end);
      if (!body.trim()) {
        continue;
      }
      blocks.push({
        content: padToOffset(source, start, body),
        ext
      });
    }
  }

  return blocks;
}

function createExclusiveTempFile(dir, base, index, content, ext) {
  for (let attempt = 0; attempt < 16; attempt++) {
    const token = randomBytes(8).toString('hex');
    const tempName = `${TEMP_FILE_PREFIX}${process.pid}_${token}_${index}_${base}.${ext}`;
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

const createdTempPaths = [];
let activeChild = null;
let interruptedSignal = null;

function cleanupTempFiles() {
  while (createdTempPaths.length > 0) {
    const tempPath = createdTempPaths.pop();
    if (tempPath && existsSync(tempPath)) {
      rmSync(tempPath, { force: true });
    }
  }
}

const onSignal = signal => {
  interruptedSignal = signal;
  if (activeChild && !activeChild.killed) {
    activeChild.kill(signal);
  }
  cleanupTempFiles();
  process.exit(signal === 'SIGINT' ? 130 : 143);
};

process.once('SIGINT', onSignal);
process.once('SIGTERM', onSignal);

function runOxlintJson(oxlintBin, args) {
  return new Promise(resolvePromise => {
    const child = spawn(process.execPath, [oxlintBin, '-f', 'json', ...args], {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    activeChild = child;
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      stdout += chunk;
    });
    child.stderr.on('data', chunk => {
      stderr += chunk;
    });
    child.on('close', (status, signal) => {
      if (activeChild === child) {
        activeChild = null;
      }
      const result = { status, signal, stdout, stderr };
      if (signal || interruptedSignal) {
        resolvePromise({ ok: false, result, report: null });
        return;
      }
      const trimmed = stdout.trim();
      if (!trimmed) {
        resolvePromise({ ok: false, result, report: null });
        return;
      }
      try {
        const report = JSON.parse(trimmed);
        resolvePromise({ ok: true, result, report });
      } catch {
        resolvePromise({ ok: false, result, report: null });
      }
    });
  });
}

function diagnosticKey(diag) {
  const firstLabel = Array.isArray(diag.labels) ? diag.labels[0] : undefined;
  const line = firstLabel?.span?.line ?? 0;
  const column = firstLabel?.span?.column ?? 0;
  return `${diag.filename}\0${line}\0${column}\0${diag.code ?? ''}`;
}

function formatDefaultReport(diagnostics, warnings, errors, maxWarnings, meta) {
  const lines = [];
  for (const diag of diagnostics) {
    const firstLabel = Array.isArray(diag.labels) ? diag.labels[0] : undefined;
    const line = firstLabel?.span?.line ?? 0;
    const column = firstLabel?.span?.column ?? 0;
    const loc = line > 0 ? `${diag.filename}:${line}:${column}` : diag.filename;
    const code = diag.code ? ` ${diag.code}` : '';
    lines.push(`${loc}: ${diag.severity}${code}: ${diag.message}`);
    if (diag.help) {
      lines.push(`  help: ${diag.help}`);
    }
  }
  lines.push(
    `Found ${warnings} ${warnings === 1 ? 'warning' : 'warnings'} and ${errors} ${errors === 1 ? 'error' : 'errors'}.`
  );
  if (warnings > maxWarnings) {
    lines.push(
      `Exceeded maximum number of warnings (${warnings} > ${maxWarnings}).`
    );
  }
  lines.push(
    `Finished on ${meta.number_of_files} ${meta.number_of_files === 1 ? 'file' : 'files'} with ${meta.number_of_rules} rules.`
  );
  return `${lines.join('\n')}\n`;
}

const rootDir = process.cwd();
const oxlintBin = resolveOxlintBin();
const {
  outputFormat,
  maxWarnings,
  quiet,
  sharedFlags,
  step1OnlyFlags,
  targets
} = parseCliArgs(process.argv.slice(2));

const step1Args = [
  '--ignore-pattern',
  TEMP_FILE_IGNORE_GLOB,
  ...sharedFlags,
  ...step1OnlyFlags,
  ...targets
];
const step1 = await runOxlintJson(oxlintBin, step1Args);

if (!step1.ok || !step1.report) {
  if (step1.result.signal) {
    cleanupTempFiles();
    process.exit(step1.result.signal === 'SIGINT' ? 130 : 143);
  }
  if (step1.result.stdout) {
    process.stdout.write(step1.result.stdout);
  }
  if (step1.result.stderr) {
    process.stderr.write(step1.result.stderr);
  }
  const exitCode = step1.result.status ?? 1;
  process.exit(exitCode === 0 ? 1 : exitCode);
}

const sfcFiles = collectSfcFiles(rootDir, targets);
const tempMappings = [];

const parsers = sfcFiles.length > 0 ? loadFrameworkParsers() : null;

try {
  for (const sfcFile of sfcFiles) {
    const source = readFileSync(sfcFile, 'utf8');
    const blocks = parsers
      ? extractTsScriptBlocks(sfcFile, source, parsers)
      : [];
    blocks.forEach((block, index) => {
      const tempPath = createExclusiveTempFile(
        dirname(sfcFile),
        basename(sfcFile),
        index,
        block.content,
        block.ext
      );
      createdTempPaths.push(tempPath);
      const tempRel = relative(rootDir, tempPath);
      const origRel = relative(rootDir, sfcFile);
      tempMappings.push({
        tempPath,
        tempPathPosix: tempPath.replaceAll('\\', '/'),
        tempRel,
        tempRelPosix: tempRel.replaceAll('\\', '/'),
        origRelPosix: origRel.replaceAll('\\', '/')
      });
    });
  }

  let step2Report = null;
  if (tempMappings.length > 0) {
    const step2 = await runOxlintJson(oxlintBin, [
      '-A',
      'no-unused-vars',
      '-A',
      'prefer-const',
      '-A',
      'react/rules-of-hooks',
      ...sharedFlags,
      ...tempMappings.map(m => m.tempRel)
    ]);

    if (!step2.ok || !step2.report) {
      if (step2.result.signal) {
        process.exitCode = step2.result.signal === 'SIGINT' ? 130 : 143;
      } else {
        if (step2.result.stdout) {
          process.stdout.write(step2.result.stdout);
        }
        if (step2.result.stderr) {
          process.stderr.write(step2.result.stderr);
        }
        const exitCode = step2.result.status ?? 1;
        process.exitCode = exitCode === 0 ? 1 : exitCode;
      }
      step2Report = null;
    } else {
      step2Report = step2.report;
    }
  }

  if (process.exitCode === undefined) {
    const tempToOrig = new Map();
    for (const m of tempMappings) {
      tempToOrig.set(m.tempPath, m.origRelPosix);
      tempToOrig.set(m.tempPathPosix, m.origRelPosix);
      tempToOrig.set(m.tempRel, m.origRelPosix);
      tempToOrig.set(m.tempRelPosix, m.origRelPosix);
    }

    const deduped = [];
    const seen = new Set();

    const addDiagnostic = rawDiag => {
      const normalizedFilename = String(rawDiag.filename ?? '').replaceAll(
        '\\',
        '/'
      );
      const mappedFilename =
        tempToOrig.get(rawDiag.filename) ??
        tempToOrig.get(normalizedFilename) ??
        normalizedFilename;
      const diag = { ...rawDiag, filename: mappedFilename };
      const key = diagnosticKey(diag);
      if (seen.has(key)) {
        return;
      }
      seen.add(key);
      deduped.push(diag);
    };

    for (const diag of step1.report.diagnostics ?? []) {
      addDiagnostic(diag);
    }
    if (step2Report) {
      for (const diag of step2Report.diagnostics ?? []) {
        addDiagnostic(diag);
      }
    }

    let warnings = 0;
    let errors = 0;
    for (const diag of deduped) {
      if (diag.severity === 'error') {
        errors++;
      } else if (diag.severity === 'warning') {
        warnings++;
      }
    }

    const outputDiagnostics = quiet
      ? deduped.filter(d => d.severity === 'error')
      : deduped;

    const mergedReport = {
      diagnostics: outputDiagnostics,
      number_of_files: step1.report.number_of_files ?? 0,
      number_of_rules: step1.report.number_of_rules ?? 0,
      threads_count: step1.report.threads_count ?? 1,
      start_time: step1.report.start_time ?? 0
    };

    if (outputFormat === 'json') {
      process.stdout.write(`${JSON.stringify(mergedReport, null, 2)}\n`);
    } else {
      process.stdout.write(
        formatDefaultReport(
          outputDiagnostics,
          warnings,
          errors,
          maxWarnings,
          mergedReport
        )
      );
    }

    process.exitCode = errors > 0 || warnings > maxWarnings ? 1 : 0;
  }
} finally {
  process.off('SIGINT', onSignal);
  process.off('SIGTERM', onSignal);
  cleanupTempFiles();
}
