import { fromAction } from 'svelte/attachments';

import { mountCounter, type CounterOptions } from './dom';

export type { CounterOptions } from './dom';

export function attachCounter(options: () => CounterOptions) {
  return fromAction(mountCounter, options);
}
