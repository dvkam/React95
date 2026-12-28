// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  checkReport,
  checkRequests,
  limits,
  modernControls
} from './control-budgets.mjs';

function report(encoding) {
  const runs = {};
  const nearestRank = {};
  for (const [name, budget] of Object.entries(limits)) {
    const total = budget[encoding] + 3000;
    runs[name] = Array.from({ length: 3 }, () => ({
      initial: { requests: 3, total },
      total: { requests: 3, total }
    }));
    nearestRank[name] = {
      tabs: { count: 60, p95: 25 },
      numbers: { count: 60, p95: 25 }
    };
  }
  return { runs, encoding, latencyMs: { nearestRank } };
}

describe('Artwork budgets', () => {
  it('catches extra assets and deferred requests even under the byte limit', () => {
    expect(() => checkRequests('html', 4, 4)).toThrow(/initial requests/);
    expect(() => checkRequests('vue', 2, 3)).toThrow(/requests after load/);
  });

  it.each(['gzip', 'br'])(
    'checks every cold run against the %s limit',
    encoding => {
      const data = report(encoding);
      expect(() => checkReport(data)).not.toThrow();
      const last = data.runs.solid.at(-1);
      last.total.total++;
      expect(() => checkReport(data)).toThrow(/solid additional bytes/);
      last.initial.total++;
      expect(() => checkReport(data)).toThrow(/solid .* wire bytes/);
    }
  );

  it.each(modernControls)(
    'checks the frame and timing budgets for %s in every app',
    control => {
      const data = report('gzip');
      for (const timings of Object.values(data.latencyMs.nearestRank)) {
        for (const name of modernControls)
          timings[name] = { count: 60, p95: 25 };
        for (const timing of Object.values(timings)) timing.lateFrames = 0;
      }
      expect(() => checkReport(data, true)).not.toThrow();
      const timing = data.latencyMs.nearestRank.svelte[control];
      timing.lateFrames = 1;
      expect(() => checkReport(data, true)).toThrow(
        'svelte ' + control + ' missed the first frame'
      );
      timing.lateFrames = 0;
      timing.p95 = 26;
      expect(() => checkReport(data, true)).toThrow(
        'svelte ' + control + ' p95 ms'
      );
      timing.p95 = 25;
      timing.count = 59;
      expect(() => checkReport(data, true)).toThrow();
    }
  );

  it.each(['tabs', 'numbers'])(
    'rejects a slow %s result or missing samples',
    control => {
      const data = report('gzip');
      const timing = data.latencyMs.nearestRank.angular[control];
      timing.p95 = 32;
      expect(() => checkReport(data)).toThrow(/angular .* p95/);
      timing.p95 = 15;
      timing.count--;
      expect(() => checkReport(data)).toThrow();
    }
  );
});
