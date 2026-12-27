import { forwardRef } from 'react';

import { scopeClassCss, themeToCssVarDeclarations } from '../common/compat';
import { mergeClassName } from '../common/layout';
import { createLayoutCompat } from '../common/layoutCompat';
import styled from '../common/styled';
import {
  TABLE_CLASS_NAME,
  TableBody as Body,
  TableDataCell as Cell,
  TableRow as Row,
  TableHead as Head,
  TableHeadCell as Heading,
  type TableProps,
  type TableBodyProps,
  type TableDataCellProps,
  type TableRowProps,
  type TableHeadProps,
  type TableHeadCellProps
} from './Table';

import tableCss from './Table.css?raw';

// Each section starts with its base selector. Split there so nested
// media queries survive and minifying the raw CSS cannot remove the boundary.
function rules(part: string, next?: string) {
  const start = tableCss.indexOf(`.kit95-table-${part}`);
  const end = next ? tableCss.indexOf(`.kit95-table-${next}`) : tableCss.length;
  return tableCss.slice(start, end);
}

const FrameBase = styled.div`
  ${scopeClassCss(rules('frame', 'body'), 'kit95-table-frame')}
`;
const Frame = styled(FrameBase)`
  ${({ theme }) => themeToCssVarDeclarations(theme, ['borderDark', 'borderDarkest', 'borderLight', 'borderLightest'])}
`;
const Element = styled.table``;

const Table = forwardRef<HTMLTableElement, TableProps>(
  ({ as, className, ...props }, ref) => (
    <Frame>
      <Element
        {...props}
        as={as as React.ElementType | undefined}
        className={mergeClassName(TABLE_CLASS_NAME, className)}
        ref={ref}
      />
    </Frame>
  )
);
Table.displayName = 'Table';

const TableBody = /* @__PURE__ */ createLayoutCompat<
  HTMLTableSectionElement,
  TableBodyProps
>({
  Component: Body,
  className: 'kit95-table-body',
  rawCss: rules('body', 'head'),
  displayName: 'TableBody',
  tag: 'tbody',
  themeKeys: ['canvas']
});

const TableHead = /* @__PURE__ */ createLayoutCompat<
  HTMLTableSectionElement,
  TableHeadProps
>({
  Component: Head,
  className: 'kit95-table-head',
  rawCss: rules('head', 'row'),
  displayName: 'TableHead',
  tag: 'thead'
});

const TableRow = /* @__PURE__ */ createLayoutCompat<
  HTMLTableRowElement,
  TableRowProps
>({
  Component: Row,
  className: 'kit95-table-row',
  rawCss: rules('row', 'cell'),
  displayName: 'TableRow',
  tag: 'tr',
  themeKeys: ['canvasText', 'canvasTextInvert', 'hoverBackground']
});

const TableDataCell = /* @__PURE__ */ createLayoutCompat<
  HTMLTableCellElement,
  TableDataCellProps
>({
  Component: Cell,
  className: 'kit95-table-cell',
  rawCss: rules('cell', 'heading'),
  displayName: 'TableDataCell',
  tag: 'td'
});

const TableHeadCell = /* @__PURE__ */ createLayoutCompat<
  HTMLTableCellElement,
  TableHeadCellProps
>({
  Component: Heading,
  className: 'kit95-table-heading',
  rawCss: rules('heading'),
  displayName: 'TableHeadCell',
  tag: 'th',
  themeKeys: [
    'material',
    'materialText',
    'materialTextDisabled',
    'materialTextDisabledShadow',
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest'
  ]
});

export {
  TABLE_CLASS_NAME,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableDataCell,
  TableHeadCell,
  type TableProps,
  type TableBodyProps,
  type TableHeadProps,
  type TableRowProps,
  type TableDataCellProps,
  type TableHeadCellProps
};
