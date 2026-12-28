import { angularControl } from '../common/adapters/angular';
import { mountTable } from './dom';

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
export const connectTable = /* @__PURE__ */ angularControl(mountTable);
