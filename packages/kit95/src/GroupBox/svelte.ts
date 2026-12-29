import { fromAction } from 'svelte/attachments';

import { mountGroupBox, type GroupBoxOptions } from './dom';

export type { GroupBoxOptions } from './dom';

export function attachGroupBox(options: () => GroupBoxOptions) {
  return fromAction(mountGroupBox, options);
}
