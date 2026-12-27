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

function utf8ByteOffset(source, utf16Offset) {
  return Buffer.byteLength(source.slice(0, utf16Offset), 'utf8');
}

function padToOffset(source, startOffset, body) {
  const origPrefix = source.slice(0, startOffset);
  const paddedPrefix = origPrefix.replace(/[^\r\n]+/g, segment =>
    ' '.repeat(Buffer.byteLength(segment, 'utf8'))
  );
  const byteDelta =
    Buffer.byteLength(origPrefix, 'utf8') -
    Buffer.byteLength(paddedPrefix, 'utf8');
  return { content: paddedPrefix + body, byteDelta };
}

function makeParseErrorDiagnostic(origRelPosix, source, error) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : String(error);

  let line = 1;
  let column = 1;
  let offset = 0;

  if (typeof error === 'object' && error !== null) {
    if ('loc' in error && error.loc && typeof error.loc === 'object') {
      const start = error.loc.start;
      if (start && typeof start === 'object') {
        line = typeof start.line === 'number' ? start.line : 1;
        column = typeof start.column === 'number' ? start.column : 1;
        offset =
          typeof start.offset === 'number'
            ? utf8ByteOffset(source, start.offset)
            : 0;
      }
    } else if (
      'start' in error &&
      error.start &&
      typeof error.start === 'object'
    ) {
      line = typeof error.start.line === 'number' ? error.start.line : 1;
      column =
        typeof error.start.column === 'number' ? error.start.column + 1 : 1;
      if (
        'position' in error &&
        Array.isArray(error.position) &&
        typeof error.position[0] === 'number'
      ) {
        offset = utf8ByteOffset(source, error.position[0]);
      }
    }
  }

  return {
    message,
    code: 'sfc(parse-error)',
    severity: 'error',
    filename: origRelPosix,
    labels: [{ span: { offset, length: 1, line, column } }]
  };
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

function extractTsScriptBlocks(filePath, origRelPosix, source, parsers) {
  const blocks = [];
  const parseDiagnostics = [];

  if (filePath.endsWith('.vue')) {
    try {
      const { descriptor, errors } = parsers.parseVue(source, {
        filename: filePath
      });
      if (Array.isArray(errors)) {
        for (const err of errors) {
          parseDiagnostics.push(
            makeParseErrorDiagnostic(origRelPosix, source, err)
          );
        }
      }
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
        const padded = padToOffset(
          source,
          block.loc.start.offset,
          block.content
        );
        blocks.push({
          content: padded.content,
          byteDelta: padded.byteDelta,
          ext
        });
      }
    } catch (error) {
      parseDiagnostics.push(
        makeParseErrorDiagnostic(origRelPosix, source, error)
      );
    }
    return { blocks, parseDiagnostics };
  }

  if (filePath.endsWith('.svelte')) {
    try {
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
        const padded = padToOffset(source, start, body);
        blocks.push({
          content: padded.content,
          byteDelta: padded.byteDelta,
          ext
        });
      }
    } catch (error) {
      parseDiagnostics.push(
        makeParseErrorDiagnostic(origRelPosix, source, error)
      );
    }
  }

  return { blocks, parseDiagnostics };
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
const parseDiagnostics = [];

try {
  for (const sfcFile of sfcFiles) {
    const source = readFileSync(sfcFile, 'utf8');
    const origRel = relative(rootDir, sfcFile);
    const origRelPosix = origRel.replaceAll('\\', '/');
    const extracted = parsers
      ? extractTsScriptBlocks(sfcFile, origRelPosix, source, parsers)
      : { blocks: [], parseDiagnostics: [] };
    parseDiagnostics.push(...extracted.parseDiagnostics);
    extracted.blocks.forEach((block, index) => {
      const tempPath = createExclusiveTempFile(
        dirname(sfcFile),
        basename(sfcFile),
        index,
        block.content,
        block.ext
      );
      createdTempPaths.push(tempPath);
      const tempRel = relative(rootDir, tempPath);
      tempMappings.push({
        tempPath,
        tempPathPosix: tempPath.replaceAll('\\', '/'),
        tempRel,
        tempRelPosix: tempRel.replaceAll('\\', '/'),
        origRelPosix,
        byteDelta: block.byteDelta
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
    const tempToMapping = new Map();
    for (const m of tempMappings) {
      tempToMapping.set(m.tempPath, m);
      tempToMapping.set(m.tempPathPosix, m);
      tempToMapping.set(m.tempRel, m);
      tempToMapping.set(m.tempRelPosix, m);
    }

    const deduped = [];
    const seen = new Set();

    const addDiagnostic = rawDiag => {
      const normalizedFilename = String(rawDiag.filename ?? '').replaceAll(
        '\\',
        '/'
      );
      const mapping =
        tempToMapping.get(rawDiag.filename) ??
        tempToMapping.get(normalizedFilename);
      const mappedFilename = mapping
        ? mapping.origRelPosix
        : normalizedFilename;
      const mappedLabels =
        mapping && mapping.byteDelta !== 0 && Array.isArray(rawDiag.labels)
          ? rawDiag.labels.map(label =>
              label?.span && typeof label.span.offset === 'number'
                ? {
                    ...label,
                    span: {
                      ...label.span,
                      offset: label.span.offset + mapping.byteDelta
                    }
                  }
                : label
            )
          : rawDiag.labels;
      const diag = {
        ...rawDiag,
        filename: mappedFilename,
        ...(mappedLabels !== undefined ? { labels: mappedLabels } : {})
      };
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
    for (const diag of parseDiagnostics) {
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
