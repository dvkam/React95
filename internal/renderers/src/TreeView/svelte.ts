import { fromAction } from 'svelte/attachments';

import { mountTreeView, type TreeViewOptions } from './dom';

export type { TreeViewItem, TreeViewOptions } from './dom';

export function attachTreeView<T = string | number>(
  options: () => TreeViewOptions<T>
) {
  return fromAction(mountTreeView<T>, options);
}
