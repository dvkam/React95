import { fromAction } from 'svelte/attachments';

import { mountToolbar, type ToolbarOptions } from './dom';

export type { ToolbarOptions } from './dom';

export function attachToolbar(options: () => ToolbarOptions) {
  return fromAction(mountToolbar, options);
}
