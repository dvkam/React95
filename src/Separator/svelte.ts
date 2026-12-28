import { fromAction } from 'svelte/attachments';

import { mountSeparator, type SeparatorOptions } from './dom';

export type { SeparatorOptions } from './dom';

export function attachSeparator(options: () => SeparatorOptions) {
  return fromAction(mountSeparator, options);
}
