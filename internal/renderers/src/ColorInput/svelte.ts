import { fromAction } from 'svelte/attachments';

import { mountColorInput, type ColorInputOptions } from './dom';

export type { ColorInputOptions } from './dom';

export function attachColorInput(options: () => ColorInputOptions) {
  return fromAction(mountColorInput, options);
}
