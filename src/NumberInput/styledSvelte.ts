import { fromAction } from 'svelte/attachments';

import { mountNumberInput, type NumberInputOptions } from './dom';

export type { NumberInputOptions } from './dom';

export function attachNumberInput(options: () => NumberInputOptions) {
  return fromAction(mountNumberInput, options);
}
