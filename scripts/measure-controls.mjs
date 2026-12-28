import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';
import { checkReport, modernControls, sampleKey } from './control-budgets.mjs';
import { checkControls } from './verify-examples.mjs';

const directory = process.argv[2];
if (!directory) {
  throw new Error('Pass the directory created by verify:package --examples.');
}
const examples = resolve(directory, 'examples');
const { chromium } = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const encoding = process.argv.includes('--brotli') ? 'br' : 'gzip';
const names = ['html', 'react', 'angular', 'vue', 'solid', 'svelte'];
const check = process.argv.includes('--check');
const controls = ['tabs', 'numbers'].filter(
  control => check || process.argv.includes('--' + control)
);
const modern = process.argv.includes('--modern');
if (modern) controls.push(...modernControls);
const samplesPerRun = 20;

function assets(name) {
  const dist = join(
    examples,
    name,
    'dist/controls',
    name === 'angular' ? 'browser' : ''
  );
  const files = new Map([['/', readFileSync(join(dist, 'index.html'))]]);
  for (const file of readdirSync(dist, { recursive: true })) {
    if (file.endsWith('.js') || file.endsWith('.css')) {
      files.set(
        '/' + file.split(sep).join('/'),
        readFileSync(join(dist, file))
      );
    }
  }
  return files;
}

async function prepare(page, control) {
  const role = (role, name) => page.getByRole(role, { name });
  switch (control) {
    case 'tabs':
      await page.getByRole('tab', { name: 'General', selected: true }).focus();
      return [
        ['ArrowRight', 'Paper'],
        ['ArrowLeft', 'General']
      ];
    case 'numbers': {
      const field = page.locator('input[name="copies"]');
      assert.equal(await field.inputValue(), '2');
      await field.focus();
      return [
        ['ArrowUp', '4'],
        ['ArrowDown', '2']
      ];
    }
    case 'filterBar':
      await role('button', /Add filter/).focus();
      return [
        ['Enter', 'open'],
        ['Escape', 'closed']
      ];
    case 'versionCompare':
      await role('slider', 'Reveal my copy versus shared copy').focus();
      return [
        ['ArrowRight', '51'],
        ['ArrowLeft', '50']
      ];
    case 'tokenField':
      await role('combobox', 'Find a person').fill('Sam');
      await role('option', /Legal/).waitFor();
      return [
        ['ArrowDown', 'Design'],
        ['ArrowDown', 'Legal']
      ];
    case 'presenceGroup':
      await role('button', /more|people here/).focus();
      return [
        ['Enter', 'true'],
        ['Enter', 'false']
      ];
    default:
      throw new Error('Unknown control ' + control);
  }
}

async function measureLatency(page, control) {
  const keys = await prepare(page, control);
  const samples = [];
  // Warm up both transitions before counting samples.
  for (let pair = 0; pair <= samplesPerRun / 2; pair++) {
    for (const [key, expected] of keys) {
      const sample = await sampleKey(page, key, expected, control);
      if (pair) samples.push(sample);
    }
  }
  if (control === 'tokenField') {
    await page.keyboard.press('Escape');
    await page.getByRole('combobox', { name: 'Find a person' }).fill('');
    await page.keyboard.press('Escape');
  }
  return samples;
}

function summarize(runs) {
  const summary = {};
  for (const name of names) {
    summary[name] = {};
    for (const control of controls) {
      const times = runs[name]
        .flatMap(run => run.latencyMs[control])
        .sort((a, b) => a - b);
      const percentile = p => times[Math.ceil(times.length * p) - 1];
      summary[name][control] = {
        count: times.length,
        lateFrames: runs[name].reduce(
          (count, run) => count + run.frames[control].filter(n => n > 1).length,
          0
        ),
        p50: percentile(0.5),
        p95: percentile(0.95)
      };
    }
  }
  return summary;
}

async function measure(browser, name) {
  const server = await serve(assets(name), encoding);
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const errors = [];
  try {
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => errors.push(request.url()));
    page.on('response', response => {
      if (!response.ok()) errors.push(response.url());
    });
    await page.goto(server.url);
    await page.waitForLoadState('networkidle');
    const initial = server.snapshot();
    const latencyMs = {};
    const frames = {};
    for (const control of controls) {
      const observations = await measureLatency(page, control);
      latencyMs[control] = observations.map(sample => sample.ms);
      frames[control] = observations.map(sample => sample.frames);
    }
    await checkControls(page);
    await page.waitForLoadState('networkidle');
    const total = server.snapshot();
    assert.deepEqual(errors, []);
    assert.ok(
      server.requests.every(
        request => request.method === 'GET' && request[encoding] > 0
      )
    );
    return controls.length
      ? { initial, total, latencyMs, frames }
      : { initial, total };
  } finally {
    await page.close();
    server.close();
  }
}

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: 'chrome' }
);
try {
  const runs = Object.fromEntries(names.map(name => [name, []]));
  for (let trial = 0; trial < 3; trial++) {
    for (const name of names) runs[name].push(await measure(browser, name));
  }
  const report = {
    node: process.version,
    browser: browser.version(),
    encoding,
    runs
  };
  if (controls.length) {
    report.latencyMs = {
      method:
        'Capturing keydown to first animation frame observing the expected focused DOM state. Includes frame scheduling, excludes paint and presentation.',
      warmupKeysPerRun: 2,
      samplesPerRun,
      nearestRank: summarize(runs)
    };
  }
  console.log(JSON.stringify(report, null, 2));
  if (check) checkReport(report, modern);
} finally {
  await browser.close();
}
