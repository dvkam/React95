import { fromAction } from 'svelte/attachments';

import { mountTreeView, type TreeViewOptions } from './dom';

export type { TreeViewOptions } from './dom';

export function attachTreeView(options: () => TreeViewOptions) {
  return fromAction(mountTreeView, options);
}
