import type { CommonStyledProps } from '../types';
import { tablePart } from './part';

type TableDataCellProps = React.TdHTMLAttributes<HTMLTableCellElement> &
  CommonStyledProps;

const TableDataCell = /* @__PURE__ */ tablePart<
  HTMLTableCellElement,
  TableDataCellProps
>('td', 'kit95-table-cell', 'TableDataCell');

export { TableDataCell, type TableDataCellProps };
