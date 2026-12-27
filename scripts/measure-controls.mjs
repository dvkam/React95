import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import { serve } from '../examples/html/benchmark/http.mjs';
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
const controls = ['tabs', 'numbers'].filter(control =>
  process.argv.includes('--' + control)
);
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

async function timeKey(page, key, expected) {
  // Arm before pressing so neither Playwright round trip is in the sample.
  const probe = await page.evaluateHandle(
    ({ key, expected }) => {
      const { promise, resolve, reject } = Promise.withResolvers();
      const timeout = setTimeout(
        () => reject(new Error(`${key} did not reach ${expected}`)),
        5000
      );
      window.addEventListener(
        'keydown',
        event => {
          const start = performance.now();
          if (event.key !== key) return;
          function check() {
            const active = document.activeElement;
            const ready = active.matches('input[name="copies"]')
              ? active.value === expected
              : active.matches('[role="tab"][aria-selected="true"]') &&
                active.textContent.trim() === expected;
            if (ready) {
              clearTimeout(timeout);
              resolve(Number((performance.now() - start).toFixed(1)));
            } else requestAnimationFrame(check);
          }
          requestAnimationFrame(check);
        },
        { capture: true, once: true }
      );
      return { promise };
    },
    { key, expected }
  );
  try {
    await page.keyboard.press(key);
    return await probe.evaluate(result => result.promise);
  } finally {
    await probe.dispose();
  }
}

async function measureLatency(page, control) {
  const tabs = control === 'tabs';
  const target = tabs
    ? page.getByRole('tab', { name: 'General', selected: true })
    : page.locator('input[name="copies"]');
  if (!tabs) assert.equal(await target.inputValue(), '2');
  await target.focus();
  const samples = [];
  // Warm up both directions and always restore the starting state.
  for (let pair = 0; pair <= samplesPerRun / 2; pair++) {
    const forward = tabs
      ? await timeKey(page, 'ArrowRight', 'Paper')
      : await timeKey(page, 'ArrowUp', '4');
    const back = tabs
      ? await timeKey(page, 'ArrowLeft', 'General')
      : await timeKey(page, 'ArrowDown', '2');
    if (pair > 0) samples.push(forward, back);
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
    for (const control of controls) {
      latencyMs[control] = await measureLatency(page, control);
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
    return controls.length ? { initial, total, latencyMs } : { initial, total };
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
} finally {
  await browser.close();
}
