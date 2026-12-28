import { fromAction } from 'svelte/attachments';

import { mountSelect, type SelectOptions } from './dom';

export type { SelectOptions } from './dom';

export function attachSelect(options: () => SelectOptions) {
  return fromAction(mountSelect, options);
}
