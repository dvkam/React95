import { fromAction } from 'svelte/attachments';

import { mountTable, type TableOptions } from './dom';

export type { TableOptions } from './dom';

export function attachTable(options: () => TableOptions) {
  return fromAction(mountTable, options);
}
