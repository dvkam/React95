import { execFileSync, spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import {
  basename,
  delimiter,
  dirname,
  extname,
  isAbsolute,
  join,
  relative,
  resolve
} from 'node:path';
import { gunzipSync } from 'node:zlib';

const require = createRequire(import.meta.url);

export function resolvePackageBin(packageName, binName = packageName) {
  const pkgJsonPath = require.resolve(`${packageName}/package.json`);
  const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
  const binRel = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.[binName];
  if (!binRel) {
    throw new Error(`Could not find "${binName}" bin entry in ${pkgJsonPath}`);
  }
  return resolve(dirname(pkgJsonPath), binRel);
}

export function execNodeCli(cliPath, args, options = {}) {
  return execFileSync(process.execPath, [cliPath, ...args], options);
}

export function formatCmdArg(arg) {
  if (/[\r\n]/.test(arg)) {
    throw new Error(`Cannot pass multiline argument to cmd.exe: ${arg}`);
  }
  return `"${arg.replaceAll('"', '""')}"`;
}

export function formatCmdCommand(executable, args) {
  const parts = [executable, ...args].map(formatCmdArg);
  return `"${parts.join(' ')}"`;
}

function findWindowsCommand(command, env = process.env) {
  const pathEnv = env.PATH ?? env.Path ?? '';
  const pathExt = (env.PATHEXT ?? '.COM;.EXE;.BAT;.CMD')
    .split(';')
    .filter(Boolean);
  const hasExt = extname(command) !== '';
  const candidates = hasExt
    ? [command]
    : pathExt.map(ext => `${command}${ext}`);

  for (const dir of pathEnv.split(delimiter).filter(Boolean)) {
    for (const candidate of candidates) {
      const fullPath = join(dir, candidate);
      if (existsSync(fullPath)) {
        return fullPath;
      }
    }
  }
  return null;
}

function execWindowsBatch(run, batchPath, args, options) {
  const comspec = process.env.ComSpec || 'cmd.exe';
  return run(comspec, ['/d', '/s', '/c', formatCmdCommand(batchPath, args)], {
    ...options,
    windowsVerbatimArguments: true
  });
}

function executeManager(run, command, args, options) {
  if (command === 'pnpm') {
    const npmExecPath = process.env.npm_execpath;
    if (
      npmExecPath &&
      existsSync(npmExecPath) &&
      basename(npmExecPath).toLowerCase().includes('pnpm')
    ) {
      const ext = extname(npmExecPath).toLowerCase();
      if (ext === '.js' || ext === '.cjs' || ext === '.mjs') {
        return run(process.execPath, [npmExecPath, ...args], options);
      }
      if (process.platform === 'win32' && (ext === '.cmd' || ext === '.bat')) {
        return execWindowsBatch(run, npmExecPath, args, options);
      }
      return run(npmExecPath, args, options);
    }
  }

  if (command === 'npm') {
    const nodeDir = dirname(process.execPath);
    const npmCliPath =
      process.platform === 'win32'
        ? resolve(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js')
        : resolve(
            nodeDir,
            '..',
            'lib',
            'node_modules',
            'npm',
            'bin',
            'npm-cli.js'
          );
    if (existsSync(npmCliPath)) {
      return run(process.execPath, [npmCliPath, ...args], options);
    }
  }

  if (process.platform === 'win32') {
    const resolved = findWindowsCommand(command);
    if (resolved) {
      const ext = extname(resolved).toLowerCase();
      if (ext === '.cmd' || ext === '.bat') {
        return execWindowsBatch(run, resolved, args, options);
      }
      return run(resolved, args, options);
    }
    return execWindowsBatch(run, command, args, options);
  }

  return run(command, args, options);
}

export function runPackageManager(command, args, options = {}) {
  return executeManager(execFileSync, command, args, options);
}

export function runPackageManagerAsync(command, args, options = {}) {
  return executeManager(
    (file, argv, opts) =>
      new Promise((resolve, reject) => {
        const child = spawn(file, argv, { stdio: 'inherit', ...opts });
        child.once('error', reject);
        child.once('close', (code, signal) => {
          if (code === 0) resolve();
          else
            reject(
              new Error(
                [command, ...args].join(' ') +
                  ' failed in ' +
                  opts.cwd +
                  ' (' +
                  (signal ?? code) +
                  ')'
              )
            );
        });
      }),
    command,
    args,
    options
  );
}

export function linkDirectory(targetDir, linkPath) {
  const realTarget = realpathSync.native(resolve(targetDir));
  symlinkSync(
    realTarget,
    linkPath,
    process.platform === 'win32' ? 'junction' : 'dir'
  );
}

export function removeDir(targetDir) {
  rmSync(targetDir, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100
  });
}

function readTarString(buffer, start, length) {
  const slice = buffer.subarray(start, start + length);
  const nullIndex = slice.indexOf(0);
  const end = nullIndex === -1 ? slice.length : nullIndex;
  return slice.subarray(0, end).toString('utf8');
}

function readTarOctal(buffer, start, length) {
  if ((buffer[start] & 0x80) !== 0) {
    let value = 0;
    for (let i = 1; i < length; i++) {
      value = value * 256 + buffer[start + i];
    }
    return value;
  }
  const raw = readTarString(buffer, start, length).trim();
  return raw === '' ? 0 : Number.parseInt(raw, 8);
}

function isZeroBlock(buffer, offset) {
  for (let i = 0; i < 512; i++) {
    if (buffer[offset + i] !== 0) {
      return false;
    }
  }
  return true;
}

function parsePaxRecords(buffer) {
  const records = {};
  let index = 0;
  while (index < buffer.length) {
    const spaceIndex = buffer.indexOf(0x20, index);
    if (spaceIndex === -1) {
      break;
    }
    const recordLength = Number.parseInt(
      buffer.subarray(index, spaceIndex).toString('ascii'),
      10
    );
    if (!Number.isFinite(recordLength) || recordLength <= 0) {
      break;
    }
    const record = buffer
      .subarray(spaceIndex + 1, index + recordLength - 1)
      .toString('utf8');
    const eqIndex = record.indexOf('=');
    if (eqIndex !== -1) {
      records[record.slice(0, eqIndex)] = record.slice(eqIndex + 1);
    }
    index += recordLength;
  }
  return records;
}

export function extractTarGz(tgzPath, destDir, { strip = 0 } = {}) {
  const destRoot = resolve(destDir);
  mkdirSync(destRoot, { recursive: true });
  const tar = gunzipSync(readFileSync(tgzPath));

  let offset = 0;
  let nextLongName = null;
  let paxHeaders = {};
  let globalPaxHeaders = {};

  while (offset + 512 <= tar.length) {
    if (isZeroBlock(tar, offset)) {
      break;
    }

    const name = readTarString(tar, offset, 100);
    const rawSize = readTarOctal(tar, offset + 124, 12);
    const typeFlag = String.fromCharCode(tar[offset + 156]);
    const prefix = readTarString(tar, offset + 345, 155);

    const dataStart = offset + 512;

    if (typeFlag === 'L') {
      const dataEnd = dataStart + rawSize;
      nextLongName = tar
        .subarray(dataStart, dataEnd)
        .toString('utf8')
        .replace(/\0.*$/, '');
      offset = dataStart + Math.ceil(rawSize / 512) * 512;
      continue;
    }

    if (typeFlag === 'x') {
      const dataEnd = dataStart + rawSize;
      paxHeaders = {
        ...paxHeaders,
        ...parsePaxRecords(tar.subarray(dataStart, dataEnd))
      };
      offset = dataStart + Math.ceil(rawSize / 512) * 512;
      continue;
    }

    if (typeFlag === 'g') {
      const dataEnd = dataStart + rawSize;
      globalPaxHeaders = {
        ...globalPaxHeaders,
        ...parsePaxRecords(tar.subarray(dataStart, dataEnd))
      };
      offset = dataStart + Math.ceil(rawSize / 512) * 512;
      continue;
    }

    const mergedPax = { ...globalPaxHeaders, ...paxHeaders };
    const size =
      mergedPax.size !== undefined ? Number(mergedPax.size) : rawSize;
    const dataEnd = dataStart + size;
    offset = dataStart + Math.ceil(size / 512) * 512;

    const entryPath =
      mergedPax.path ?? nextLongName ?? (prefix ? `${prefix}/${name}` : name);
    nextLongName = null;
    paxHeaders = {};

    const rawSegments = entryPath
      .replaceAll('\\', '/')
      .split('/')
      .filter(segment => segment !== '' && segment !== '.');

    if (rawSegments.some(segment => segment === '..')) {
      throw new Error(`Unsafe tar entry path: ${entryPath}`);
    }

    const strippedSegments = rawSegments.slice(strip);
    if (strippedSegments.length === 0) {
      continue;
    }

    const outPath = resolve(destRoot, ...strippedSegments);
    const rel = relative(destRoot, outPath);
    if (rel.startsWith('..') || isAbsolute(rel)) {
      throw new Error(`Tar entry escapes destination: ${entryPath}`);
    }

    if (typeFlag === '5') {
      mkdirSync(outPath, { recursive: true });
    } else if (typeFlag === '0' || typeFlag === '\0') {
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, tar.subarray(dataStart, dataEnd));
    }
  }
}
