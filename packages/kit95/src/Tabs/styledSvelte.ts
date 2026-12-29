import { fromAction } from 'svelte/attachments';

import { mountTabs, type TabsOptions } from './dom';

export type { TabsItem, TabsOptions } from './dom';

export function attachTabs(options: () => TabsOptions) {
  return fromAction(mountTabs, options);
}
