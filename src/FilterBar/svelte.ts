import { fromAction } from 'svelte/attachments';

import { mountFilterBar, type FilterBarOptions } from './dom';

export type {
  FilterBarOptions,
  FilterBarItem,
  FilterBarAddConfig
} from './dom';

export function attachFilterBar(options: () => FilterBarOptions) {
  return fromAction(mountFilterBar, options);
}
