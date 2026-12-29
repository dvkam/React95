import { fromAction } from 'svelte/attachments';

import {
  mountTable,
  type TableOptions,
  type TableSectionsOptions
} from './dom';

export type {
  TableOptions,
  TableSectionsOptions,
  TableSection,
  TableColumn,
  TableCellOptions,
  TableRowData,
  TableSort,
  TableSortDirection
} from './dom';

export function attachTable(
  options: () => TableOptions | TableSectionsOptions
) {
  return fromAction(mountTable, options);
}
