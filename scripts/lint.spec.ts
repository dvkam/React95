import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

const rootDir = resolve(import.meta.dirname, '..');
const lintScript = resolve(rootDir, 'scripts/lint.mjs');

type OxlintJsonReport = {
  diagnostics: Array<{
    code?: string;
    filename: string;
    labels?: Array<{ span?: { column?: number; line?: number } }>;
    severity: string;
  }>;
};

function runLint(args: string[]) {
  return spawnSync(process.execPath, [lintScript, ...args], {
    cwd: rootDir,
    encoding: 'utf8'
  });
}

describe('scripts/lint.mjs SFC deduplication and inline script offsets', () => {
  const tempDirs: string[] = [];

  function makeFixtureDir() {
    const dir = mkdtempSync(join(rootDir, '.tmp-lint-spec-'));
    tempDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('deduplicates 14 TS warnings + 1 inline Vue warning on the opening tag line to 15 (pass) in default and JSON', () => {
    const dir = makeFixtureDir();
    writeFileSync(
      join(dir, 'regular.ts'),
      `${Array.from({ length: 14 }, (_, i) => `console.log(${i});`).join('\n')}\n`
    );
    writeFileSync(
      join(dir, 'Inline.vue'),
      '<script setup lang="ts">console.log(2);</script>\n<template><div /></template>\n'
    );

    const def = runLint(['-W', 'no-console', dir]);
    expect(def.status).toBe(0);
    expect(def.stdout).toContain('Found 15 warnings and 0 errors.');

    const jsonRes = runLint(['-W', 'no-console', '--format=json', dir]);
    expect(jsonRes.status).toBe(0);
    const report = JSON.parse(jsonRes.stdout) as OxlintJsonReport;
    expect(report.diagnostics).toHaveLength(15);
    const vueDiags = report.diagnostics.filter(d =>
      d.filename.endsWith('Inline.vue')
    );
    expect(vueDiags).toHaveLength(1);
    expect(vueDiags[0]?.labels?.[0]?.span?.line).toBe(1);
    expect(vueDiags[0]?.labels?.[0]?.span?.column).toBe(25);
  });

  it('deduplicates 14 TS warnings + 1 inline Svelte warning on the opening tag line to 15 (pass) in default and JSON', () => {
    const dir = makeFixtureDir();
    writeFileSync(
      join(dir, 'regular.ts'),
      `${Array.from({ length: 14 }, (_, i) => `console.log(${i});`).join('\n')}\n`
    );
    writeFileSync(
      join(dir, 'Inline.svelte'),
      '<script lang="ts">console.log(2);</script>\n<div />\n'
    );

    const def = runLint(['-W', 'no-console', dir]);
    expect(def.status).toBe(0);
    expect(def.stdout).toContain('Found 15 warnings and 0 errors.');

    const jsonRes = runLint(['-W', 'no-console', '--format=json', dir]);
    expect(jsonRes.status).toBe(0);
    const report = JSON.parse(jsonRes.stdout) as OxlintJsonReport;
    expect(report.diagnostics).toHaveLength(15);
    const svelteDiags = report.diagnostics.filter(d =>
      d.filename.endsWith('Inline.svelte')
    );
    expect(svelteDiags).toHaveLength(1);
    expect(svelteDiags[0]?.labels?.[0]?.span?.line).toBe(1);
    expect(svelteDiags[0]?.labels?.[0]?.span?.column).toBe(19);
  });

  it('preserves distinct warnings on the same inline opening-tag line for Vue and Svelte (14 + 2 = 16 fails)', () => {
    for (const [name, content, expectedCols] of [
      [
        'SameLine.vue',
        '<script setup lang="ts">console.log(1); console.log(2);</script>\n<template><div /></template>\n',
        [25, 41]
      ],
      [
        'SameLine.svelte',
        '<script lang="ts">console.log(1); console.log(2);</script>\n<div />\n',
        [19, 35]
      ]
    ] as const) {
      const dir = makeFixtureDir();
      writeFileSync(
        join(dir, 'regular.ts'),
        `${Array.from({ length: 14 }, (_, i) => `console.log(${i});`).join('\n')}\n`
      );
      writeFileSync(join(dir, name), content);

      const def = runLint(['-W', 'no-console', dir]);
      expect(def.status).toBe(1);
      expect(def.stdout).toContain('Found 16 warnings and 0 errors.');

      const jsonRes = runLint(['-W', 'no-console', '--format=json', dir]);
      expect(jsonRes.status).toBe(1);
      const report = JSON.parse(jsonRes.stdout) as OxlintJsonReport;
      expect(report.diagnostics).toHaveLength(16);
      const sfcCols = report.diagnostics
        .filter(d => d.filename.endsWith(name))
        .map(d => d.labels?.[0]?.span?.column)
        .sort((a, b) => (a ?? 0) - (b ?? 0));
      expect(sfcCols).toEqual([...expectedCols]);
    }
  });

  it('catches type-aware floating promises in inline unquoted Vue/Svelte scripts and ignores commented scripts', () => {
    const dir = makeFixtureDir();
    writeFileSync(
      join(dir, 'Floating.vue'),
      '<script setup lang=ts>Promise.resolve(1);</script>\n<template><div /></template>\n'
    );
    writeFileSync(
      join(dir, 'Floating.svelte'),
      '<script lang="ts">Promise.resolve(1);</script>\n<div />\n'
    );
    writeFileSync(
      join(dir, 'Commented.vue'),
      '<!-- <script lang="ts">Promise.resolve(1);</script> -->\n<template><div /></template>\n'
    );

    const jsonRes = runLint(['--format=json', dir]);
    expect(jsonRes.status).toBe(1);
    const report = JSON.parse(jsonRes.stdout) as OxlintJsonReport;
    const floatingFiles = report.diagnostics
      .filter(d => d.code === 'typescript(no-floating-promises)')
      .map(d => d.filename)
      .sort();
    expect(floatingFiles).toHaveLength(2);
    expect(floatingFiles[0]).toMatch(/Floating\.svelte$/);
    expect(floatingFiles[1]).toMatch(/Floating\.vue$/);
  });

  it('handles Vue TSX (quoted and unquoted), generic attributes with >, empty scripts, and --quiet budget enforcement', () => {
    const dir = makeFixtureDir();
    const tsxVue = join(dir, 'Render.vue');
    const unquotedTsxVue = join(dir, 'UnquotedRender.vue');
    const genericVue = join(dir, 'Generic.vue');
    const emptyVue = join(dir, 'Empty.vue');

    writeFileSync(
      tsxVue,
      '<script setup lang="tsx">\nexport const greeting = () => <span>Hello</span>;\nvoid Promise.resolve(1);\n</script>\n<template><div /></template>\n'
    );
    writeFileSync(
      unquotedTsxVue,
      '<script setup lang=tsx>\nexport const greeting = () => <span>Hello</span>;\nvoid Promise.resolve(1);\n</script>\n<template><div /></template>\n'
    );
    writeFileSync(
      genericVue,
      '<script setup lang="ts" generic="T extends Record<string, unknown>">\nvoid Promise.resolve(42);\n</script>\n<template><div /></template>\n'
    );
    writeFileSync(
      emptyVue,
      '<script setup lang="ts"></script>\n<template><div>Hello</div></template>\n'
    );

    const clean = runLint(['--format=json', dir]);
    expect(clean.status).toBe(0);
    const cleanReport = JSON.parse(clean.stdout) as OxlintJsonReport;
    expect(cleanReport.diagnostics).toHaveLength(0);

    writeFileSync(
      tsxVue,
      '<script setup lang="tsx">\nexport const greeting = () => <span>Hello</span>;\nPromise.resolve(1);\n</script>\n<template><div /></template>\n'
    );
    const failing = runLint(['--format=json', dir]);
    expect(failing.status).toBe(1);
    const failReport = JSON.parse(failing.stdout) as OxlintJsonReport;
    expect(
      failReport.diagnostics.some(
        d =>
          d.filename.endsWith('Render.vue') &&
          d.code === 'typescript(no-floating-promises)'
      )
    ).toBe(true);

    // --quiet must still enforce the 15-warning budget while filtering warnings from output
    const quietDir = makeFixtureDir();
    writeFileSync(
      join(quietDir, 'sixteen.ts'),
      `${Array.from({ length: 16 }, (_, i) => `console.log(${i});`).join('\n')}\n`
    );
    const quietRes = runLint([
      '-W',
      'no-console',
      '--quiet',
      '--format=json',
      quietDir
    ]);
    expect(quietRes.status).toBe(1);
    const quietReport = JSON.parse(quietRes.stdout) as OxlintJsonReport;
    expect(quietReport.diagnostics).toHaveLength(0);
  });
});
