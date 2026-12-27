// @vitest-environment node
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { afterEach, describe, expect, it } from 'vitest';

import {
  execNodeCli,
  extractTarGz,
  formatCmdArg,
  formatCmdCommand,
  linkDirectory,
  removeDir,
  resolvePackageBin
} from './portable.mjs';

function createTarHeader(name, size, typeFlag = '0', prefix = '') {
  const header = Buffer.alloc(512, 0);
  header.write(name, 0, Math.min(name.length, 100), 'utf8');
  header.write('0000644\0', 100, 8, 'ascii');
  header.write('0000000\0', 108, 8, 'ascii');
  header.write('0000000\0', 116, 8, 'ascii');
  header.write(`${size.toString(8).padStart(11, '0')}\0`, 124, 12, 'ascii');
  header.write('00000000000\0', 136, 12, 'ascii');
  header.fill(0x20, 148, 156);
  header.write(typeFlag, 156, 1, 'ascii');
  header.write('ustar\0', 257, 6, 'ascii');
  header.write('00', 263, 2, 'ascii');
  if (prefix) {
    header.write(prefix, 345, Math.min(prefix.length, 155), 'utf8');
  }

  let checksum = 0;
  for (let i = 0; i < 512; i++) {
    checksum += header[i];
  }
  header.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');
  return header;
}

function createTarEntry(name, content, typeFlag = '0', prefix = '') {
  const data =
    typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  const header = createTarHeader(name, data.length, typeFlag, prefix);
  const padding = (512 - (data.length % 512)) % 512;
  return Buffer.concat([header, data, Buffer.alloc(padding, 0)]);
}

function createPaxRecord(key, value) {
  const body = ` ${key}=${value}\n`;
  let len = Buffer.byteLength(body, 'utf8') + 1;
  while (String(len).length + Buffer.byteLength(body, 'utf8') !== len) {
    len = String(len).length + Buffer.byteLength(body, 'utf8');
  }
  return `${len}${body}`;
}

function createTarGz(entries) {
  const tar = Buffer.concat([...entries, Buffer.alloc(1024, 0)]);
  return gzipSync(tar);
}

const tempDirs = [];

function createTempDir(prefix = 'react95 portable test ') {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      removeDir(dir);
    }
  }
});

describe('scripts/portable.mjs', () => {
  it('resolves and executes TypeScript and Vite JS CLIs via process.execPath', () => {
    const tscBin = resolvePackageBin('typescript', 'tsc');
    const viteBin = resolvePackageBin('vite', 'vite');

    expect(existsSync(tscBin)).toBe(true);
    expect(existsSync(viteBin)).toBe(true);

    const tscVersion = execNodeCli(tscBin, ['--version'], {
      encoding: 'utf8'
    });
    const viteVersion = execNodeCli(viteBin, ['--version'], {
      encoding: 'utf8'
    });

    expect(tscVersion).toContain('Version 7.');
    expect(viteVersion).toContain('vite/');
  });

  it('quotes Windows cmd.exe arguments and paths containing spaces', () => {
    expect(formatCmdArg('C:\\Program Files\\pnpm\\pnpm.cmd')).toBe(
      '"C:\\Program Files\\pnpm\\pnpm.cmd"'
    );
    expect(
      formatCmdCommand('C:\\Program Files\\pnpm\\pnpm.cmd', [
        'pack',
        '--pack-destination',
        'C:\\Users\\Jane Doe\\Temp'
      ])
    ).toBe(
      '""C:\\Program Files\\pnpm\\pnpm.cmd" "pack" "--pack-destination" "C:\\Users\\Jane Doe\\Temp""'
    );
    expect(() => formatCmdArg('bad\narg')).toThrow();
  });

  it('extracts gzipped tarballs with strip, ustar prefix, and PAX long paths into directories with spaces', () => {
    const workDir = createTempDir('react95 tar spaces ');
    const tgzPath = join(workDir, 'test archive.tgz');
    const destDir = join(workDir, 'extracted output');

    const longPath = `package/dist/${'nested-segment/'.repeat(8)}file with spaces.txt`;
    const paxEntry = createTarEntry(
      'PaxHeaders/long',
      createPaxRecord('path', longPath),
      'x'
    );

    const archive = createTarGz([
      createTarEntry('package/package.json', '{"name":"react95"}\n'),
      createTarEntry(
        'index.js',
        'export const ok = true;\n',
        '0',
        'package/dist'
      ),
      paxEntry,
      createTarEntry('truncated-name', 'pax-content\n')
    ]);
    writeFileSync(tgzPath, archive);

    extractTarGz(tgzPath, destDir, { strip: 1 });

    expect(readFileSync(join(destDir, 'package.json'), 'utf8')).toBe(
      '{"name":"react95"}\n'
    );
    expect(readFileSync(join(destDir, 'dist', 'index.js'), 'utf8')).toBe(
      'export const ok = true;\n'
    );
    expect(
      readFileSync(join(destDir, ...longPath.split('/').slice(1)), 'utf8')
    ).toBe('pax-content\n');
  });

  it('rejects tar entries that attempt path traversal', () => {
    const workDir = createTempDir('react95 tar traversal ');
    const tgzPath = join(workDir, 'unsafe.tgz');
    const destDir = join(workDir, 'dest');

    const archive = createTarGz([
      createTarEntry('package/../../escape.txt', 'nope')
    ]);
    writeFileSync(tgzPath, archive);

    expect(() => extractTarGz(tgzPath, destDir, { strip: 1 })).toThrow(
      /Unsafe tar entry path/
    );
  });

  it('links directories and cleans up temporary directories without removing the link target', () => {
    const workDir = createTempDir('react95 link test ');
    const targetDir = join(workDir, 'source dir');
    const linkParent = join(workDir, 'consumer dir');
    const linkPath = join(linkParent, 'linked dep');

    mkdirSync(targetDir, { recursive: true });
    mkdirSync(linkParent, { recursive: true });
    writeFileSync(join(targetDir, 'marker.txt'), 'present', 'utf8');

    linkDirectory(targetDir, linkPath);
    expect(readFileSync(join(linkPath, 'marker.txt'), 'utf8')).toBe('present');

    removeDir(linkParent);
    expect(existsSync(linkParent)).toBe(false);
    expect(readFileSync(join(targetDir, 'marker.txt'), 'utf8')).toBe('present');
  });
});
