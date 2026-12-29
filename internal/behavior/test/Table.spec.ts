// @vitest-environment node
import {
  getTableSortAttributes,
  nextTableSort,
  type TableSort
} from '../src/Table/core';

describe('Table sorting', () => {
  it('sorts a new column ascending and reverses the current column', () => {
    type Column = 'name' | 'size';
    const initial: TableSort<Column> = nextTableSort('size');
    const descending = nextTableSort('size', initial);
    expect(initial).toEqual({ column: 'size', direction: 'asc' });
    expect(descending).toEqual({ column: 'size', direction: 'desc' });
    expect(nextTableSort('size', descending)).toEqual(initial);
    expect(nextTableSort<Column>('name', descending)).toEqual({
      column: 'name',
      direction: 'asc'
    });
  });

  it('omits aria-sort for every inactive column', () => {
    expect(getTableSortAttributes()).toEqual({});
    expect(getTableSortAttributes(null)).toEqual({});
    expect(getTableSortAttributes('asc')).toEqual({ 'aria-sort': 'ascending' });
    expect(getTableSortAttributes('desc')).toEqual({
      'aria-sort': 'descending'
    });
  });
});
