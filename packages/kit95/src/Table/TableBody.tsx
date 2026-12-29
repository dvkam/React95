import type { CommonStyledProps } from '../types';
import { tablePart } from './part';

type TableBodyProps = React.HTMLAttributes<HTMLTableSectionElement> &
  CommonStyledProps;

const TableBody = /* @__PURE__ */ tablePart<
  HTMLTableSectionElement,
  TableBodyProps
>('tbody', 'kit95-table-body', 'TableBody');

export { TableBody, type TableBodyProps };
