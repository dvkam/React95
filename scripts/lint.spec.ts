// @vitest-environment node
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
    labels?: Array<{
      span?: {
        column?: number;
        length?: number;
        line?: number;
        offset?: number;
      };
    }>;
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

  // Run each output format once per warning count. The two passes over a
  // component must report each console call exactly once, in its source file.
  it.each([
    { count: 15, calls: 'console.log(1);', vue: [25], svelte: [19], status: 0 },
    {
      count: 16,
      calls: 'console.log(1); console.log(2);',
      vue: [25, 41],
      svelte: [19, 35],
      status: 1
    }
  ])(
    'reports $count distinct warnings across Vue, Svelte and TypeScript',
    ({ count, calls, vue, svelte, status }) => {
      const dir = makeFixtureDir();
      const prefix = '<!-- café -->';
      const fixtures = [
        {
          name: 'Inline.vue',
          content: `<script setup lang="ts">${calls}</script>\n<template><div /></template>\n`,
          columns: vue
        },
        {
          name: 'Inline.svelte',
          content: `<script lang="ts">${calls}</script>\n<div />\n`,
          columns: svelte
        },
        {
          name: 'NonAscii.vue',
          content: `${prefix}<script lang="ts">console.log(1);</script>\n<template><div /></template>\n`,
          columns: [33]
        },
        {
          name: 'NonAscii.svelte',
          content: `${prefix}<script lang="ts">console.log(1);</script>\n<div />\n`,
          columns: [33]
        }
      ];
      const tsCount =
        count -
        fixtures.reduce((total, fixture) => total + fixture.columns.length, 0);
      writeFileSync(
        join(dir, 'regular.ts'),
        Array.from({ length: tsCount }, (_, i) => `console.log(${i});\n`).join(
          ''
        )
      );
      for (const { name, content } of fixtures)
        writeFileSync(join(dir, name), content);

      const def = runLint(['-W', 'no-console', dir]);
      expect(def.status).toBe(status);
      expect(def.stdout).toContain(`Found ${count} warnings and 0 errors.`);
      const json = runLint(['-W', 'no-console', '--format=json', dir]);
      expect(json.status).toBe(status);
      const { diagnostics } = JSON.parse(json.stdout) as OxlintJsonReport;
      expect(diagnostics).toHaveLength(count);
      expect(
        diagnostics.filter(d => d.filename.endsWith('regular.ts'))
      ).toHaveLength(tsCount);
      for (const { name, content, columns } of fixtures) {
        const spans = diagnostics
          .filter(d => d.filename.endsWith(name))
          .map(d => d.labels?.[0]?.span);
        const positions = spans
          .map(span => span?.column)
          .sort((a, b) => (a ?? 0) - (b ?? 0));
        expect(positions).toEqual(columns);
        for (const span of spans) {
          expect(span?.line).toBe(1);
          const offset = span?.offset ?? 0;
          expect(
            Buffer.from(content)
              .subarray(offset, offset + (span?.length ?? 0))
              .toString()
          ).toBe('console.log');
        }
      }
    }
  );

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

  it('handles quoted and unquoted Vue TSX, generic attributes with > and empty scripts', () => {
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
  });

  it('enforces the warning limit even when --quiet hides the warnings', () => {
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

  it('reports malformed Svelte/Vue parse errors per file alongside TS diagnostics as one valid JSON report', () => {
    const dir = makeFixtureDir();
    writeFileSync(join(dir, 'Broken.svelte'), '{#if true}\n<div>unclosed\n');
    writeFileSync(
      join(dir, 'Broken.vue'),
      '<template><div></template>\n<script setup lang="ts">void Promise.resolve(1);</script>\n'
    );
    writeFileSync(join(dir, 'bad.ts'), 'console.log(1);\n');

    const res = runLint(['--format=json', dir]);
    expect(res.status).toBe(1);
    const report = JSON.parse(res.stdout) as OxlintJsonReport;
    expect(
      report.diagnostics.some(
        d => d.filename.endsWith('bad.ts') && d.code === 'eslint(no-console)'
      )
    ).toBe(true);
    expect(
      report.diagnostics.some(
        d =>
          d.filename.endsWith('Broken.svelte') && d.code === 'sfc(parse-error)'
      )
    ).toBe(true);
    expect(
      report.diagnostics.some(
        d => d.filename.endsWith('Broken.vue') && d.code === 'sfc(parse-error)'
      )
    ).toBe(true);
  });

  it('remaps UTF-8 byte offsets accurately after non-ASCII prefixes', () => {
    const dir = makeFixtureDir();
    const source =
      '<!-- café -->\n<script setup lang="ts">\nPromise.resolve(1);\n</script>\n<template><div /></template>\n';
    writeFileSync(join(dir, 'NonAscii.vue'), source, 'utf8');

    const res = runLint(['--format=json', dir]);
    expect(res.status).toBe(1);
    const report = JSON.parse(res.stdout) as OxlintJsonReport;
    const diag = report.diagnostics.find(
      d =>
        d.filename.endsWith('NonAscii.vue') &&
        d.code === 'typescript(no-floating-promises)'
    );
    expect(diag).toBeDefined();
    const span = diag?.labels?.[0]?.span;
    expect(span?.offset).toBeTypeOf('number');
    expect(span?.length).toBeTypeOf('number');
    const sourceBytes = Buffer.from(source, 'utf8');
    const token = sourceBytes
      .subarray(span?.offset ?? 0, (span?.offset ?? 0) + (span?.length ?? 0))
      .toString('utf8');
    expect(token).toBe('Promise.resolve(1)');
  });
});
