import assert from 'node:assert/strict';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

// Compressed response bodies for the complete Artwork page, including its runtime.
export const limits = {
  html: { gzip: 20800, br: 19900 },
  react: { gzip: 87200, br: 81600 },
  angular: { gzip: 59700, br: 57700 },
  vue: { gzip: 46000, br: 44500 },
  solid: { gzip: 32000, br: 31000 },
  svelte: { gzip: 33700, br: 32700 }
};

function within(name, metric, actual, limit) {
  assert.ok(actual <= limit, `${name} ${metric}: ${actual} exceeds ${limit}`);
}

export function checkRequests(name, initial, total) {
  within(name, 'initial requests', initial, 3);
  within(name, 'requests after load', total - initial, 0);
}

export function checkAssets(name, bodies) {
  const size = compress =>
    bodies.reduce((sum, body) => sum + compress(body).length, 0);
  const gzip = size(body => gzipSync(body, { level: 6 }));
  const br = size(body =>
    brotliCompressSync(body, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 6 }
    })
  );
  console.log(`${name} response bodies: ${gzip} B gzip, ${br} B Brotli`);
  within(name, 'gzip bytes', gzip, limits[name].gzip);
  within(name, 'Brotli bytes', br, limits[name].br);
}

// Use elapsed time on a quiet machine. CI checks the frame boundary instead.
export const modernControls = [
  'filterBar',
  'versionCompare',
  'tokenField',
  'presenceGroup'
];

export function checkReport({ runs, encoding, latencyMs }, modern = false) {
  for (const [name, budget] of Object.entries(limits)) {
    assert.equal(runs[name].length, 3, name + ' needs three cold runs');
    for (const { initial, total } of runs[name]) {
      checkRequests(name, initial.requests, total.requests);
      within(name, 'additional bytes', total.total - initial.total, 0);
      // Allow for request and response headers in the local HTTP/1.1 fixture.
      within(
        name,
        encoding + ' wire bytes',
        total.total,
        budget[encoding] + 3000
      );
    }
    for (const control of [
      'tabs',
      'numbers',
      ...(modern ? modernControls : [])
    ]) {
      const timing = latencyMs.nearestRank[name][control];
      assert.equal(timing.count, 60);
      within(name, control + ' p95 ms', timing.p95, 25);
      if (modern)
        assert.equal(
          timing.lateFrames,
          0,
          name + ' ' + control + ' missed the first frame'
        );
    }
  }
}

export async function timeKey(
  page,
  key,
  expected,
  maxFrames = Infinity,
  control
) {
  const { ms, frames } = await sampleKey(page, key, expected, control);
  within(key, 'frames until ' + expected, frames, maxFrames);
  return ms;
}

export async function sampleKey(page, key, expected, control) {
  // Arm before pressing so neither Playwright round trip is in the sample.
  const probe = await page.evaluateHandle(
    ({ key, expected, control }) => {
      function ready() {
        const active = document.activeElement;
        switch (control) {
          case 'filterBar':
            return expected === 'open'
              ? active ===
                  document.querySelector('.kit95-filter-bar__panel select')
              : active.matches('.kit95-filter-bar [aria-expanded="false"]');
          case 'versionCompare':
            return (
              active.matches('input[type=range]') &&
              active.value === expected &&
              active
                .getAttribute('aria-valuetext')
                ?.startsWith(expected + '% my copy')
            );
          case 'tokenField': {
            if (!active.matches('[role=combobox]')) return false;
            const option = document.getElementById(
              active.getAttribute('aria-activedescendant')
            );
            return (
              option?.getAttribute('aria-selected') === 'true' &&
              option.textContent.includes(expected)
            );
          }
          case 'presenceGroup': {
            const roster = document.getElementById(
              active.getAttribute('aria-controls')
            );
            return (
              active.matches('.kit95-presence-group button') &&
              active.getAttribute('aria-expanded') === expected &&
              roster?.hasAttribute('data-expanded') === (expected === 'true')
            );
          }
          default:
            return active.matches('input[name="copies"]')
              ? active.value === expected
              : active.matches('[role="tab"][aria-selected="true"]') &&
                  active.textContent.trim() === expected;
        }
      }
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
          let frames = 0;
          function check() {
            frames++;
            if (ready()) {
              clearTimeout(timeout);
              resolve({
                ms: Number((performance.now() - start).toFixed(1)),
                frames
              });
            } else requestAnimationFrame(check);
          }
          requestAnimationFrame(check);
        },
        { capture: true, once: true }
      );
      return { promise };
    },
    { key, expected, control }
  );
  try {
    await page.keyboard.press(key);
    return await probe.evaluate(result => result.promise);
  } finally {
    await probe.dispose();
  }
}
