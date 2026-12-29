export type TableCellLayout = {
  colSpan?: number;
  rowSpan?: number;
  headers?: string;
  scope?: 'col' | 'colgroup' | 'row' | 'rowgroup';
};

export type TableHeadingLayout<T> = TableCellLayout & {
  key: string;
  label: T;
  sortable?: boolean;
  disabled?: boolean;
};
