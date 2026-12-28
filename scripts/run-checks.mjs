import { availableParallelism } from 'node:os';

// Keep headroom for build tools and browsers that start their own workers.
// Stop scheduling work on a failure, then wait for the other job to finish
// before the caller disposes its browser or temporary directory.
export async function runChecks(items, check, cpus = availableParallelism()) {
  const queue = items[Symbol.iterator]();
  const failures = [];
  async function run() {
    while (!failures.length) {
      try {
        const job = queue.next();
        if (job.done) return;
        await check(job.value);
      } catch (error) {
        failures.push(error);
      }
    }
  }
  await Promise.all(cpus >= 4 ? [run(), run()] : [run()]);
  if (failures.length) throw new AggregateError(failures, 'Checks failed');
}
