import { fromAction } from 'svelte/attachments';

import { mountFilterBar, type FilterBarOptions } from './dom';

export type { FilterBarOptions } from './dom';

export function attachFilterBar(options: () => FilterBarOptions) {
  return fromAction(mountFilterBar, options);
}
