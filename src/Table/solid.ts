import { solidControl } from '../common/adapters/solid';
import { mountTable } from './dom';

export type {
  TableOptions,
  TableColumn,
  TableCellOptions,
  TableRowData,
  TableSort,
  TableSortDirection
} from './dom';
export const createTable = /* @__PURE__ */ solidControl(mountTable);
