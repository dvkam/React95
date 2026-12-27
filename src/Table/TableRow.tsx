import type { CommonStyledProps } from '../types';
import { tablePart } from './part';

type TableRowProps = React.HTMLAttributes<HTMLTableRowElement> &
  CommonStyledProps;

const TableRow = /* @__PURE__ */ tablePart<HTMLTableRowElement, TableRowProps>(
  'tr',
  'kit95-table-row',
  'TableRow'
);

export { TableRow, type TableRowProps };
