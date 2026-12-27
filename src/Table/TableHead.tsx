import type { CommonStyledProps } from '../types';
import { tablePart } from './part';

type TableHeadProps = React.HTMLAttributes<HTMLTableSectionElement> &
  CommonStyledProps;

const TableHead = /* @__PURE__ */ tablePart<
  HTMLTableSectionElement,
  TableHeadProps
>('thead', 'kit95-table-head', 'TableHead');

export { TableHead, type TableHeadProps };
