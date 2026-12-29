export type TableSortDirection = 'asc' | 'desc';

export type TableSort<Key extends string> = {
  readonly column: Key;
  readonly direction: TableSortDirection;
};

export function nextTableSort<Key extends string>(
  column: Key,
  current?: TableSort<Key> | null
): TableSort<Key> {
  const descending = current?.column === column && current.direction === 'asc';
  return { column, direction: descending ? 'desc' : 'asc' };
}

export function getTableSortAttributes(direction?: TableSortDirection | null): {
  'aria-sort'?: 'ascending' | 'descending';
} {
  if (!direction) return {};
  return { 'aria-sort': direction === 'asc' ? 'ascending' : 'descending' };
}
