import { fromAction } from 'svelte/attachments';

import { mountHandle, type HandleOptions } from './dom';

export type { HandleOptions } from './dom';

export function attachHandle(options: () => HandleOptions) {
  return fromAction(mountHandle, options);
}
