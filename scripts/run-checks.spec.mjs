// @vitest-environment node
import { expect, it } from 'vitest';

import { runChecks } from './run-checks.mjs';

it.each([
  [1, 1],
  [2, 1],
  [4, 2],
  [8, 2]
])('limits concurrent jobs on %i cores', async (cpus, limit) => {
  const finish = Promise.withResolvers();
  let active = 0,
    peak = 0;
  const seen = [];
  const work = runChecks(
    ['html', 'react', 'vue', 'solid', 'angular', 'svelte'],
    async name => {
      seen.push(name);
      active++;
      peak = Math.max(peak, active);
      await finish.promise;
      active--;
    },
    cpus
  );
  expect(active).toBe(limit);
  finish.resolve();
  await work;
  expect(peak).toBe(limit);
  expect(active).toBe(0);
  expect(seen).toEqual(['html', 'react', 'vue', 'solid', 'angular', 'svelte']);
});

it('drains both failures before the caller cleans up', async () => {
  const final = Promise.withResolvers();
  const events = [];
  const work = runChecks(
    ['html', 'react', 'vue'],
    async name => {
      events.push(name);
      if (name === 'react') await final.promise;
      throw new Error(name);
    },
    4
  ).finally(() => events.push('clean'));
  await new Promise(resolve => setImmediate(resolve));
  expect(events).toEqual(['html', 'react']);
  final.resolve();
  await expect(work).rejects.toMatchObject({
    errors: [new Error('html'), new Error('react')]
  });
  expect(events).toEqual(['html', 'react', 'clean']);
});

it('drains a running check if the next item fails to load', async () => {
  function* items() {
    yield 'html';
    throw new Error('next app');
  }
  const done = Promise.withResolvers();
  const events = [];
  const work = runChecks(
    items(),
    async name => {
      await done.promise;
      events.push(name);
    },
    4
  ).finally(() => events.push('clean'));
  await new Promise(resolve => setImmediate(resolve));
  expect(events).toEqual([]);
  done.resolve();
  await expect(work).rejects.toMatchObject({ errors: [new Error('next app')] });
  expect(events).toEqual(['html', 'clean']);
});
