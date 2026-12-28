import { fromAction } from 'svelte/attachments';

import { mountTable, type TableOptions } from './dom';

export type {
  TableOptions,
  TableColumn,
  TableCellOptions,
  TableRowData,
  TableSort,
  TableSortDirection
} from './dom';

export function attachTable(options: () => TableOptions) {
  return fromAction(mountTable, options);
}
