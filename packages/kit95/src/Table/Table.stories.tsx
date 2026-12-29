import type { Meta } from '@storybook/react-vite';
import {
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow
} from 'kit95';
import { useState } from 'react';

import { nextTableSort, type TableSort } from './core';

export default {
  title: 'Controls/Table',
  component: Table
} satisfies Meta<typeof Table>;

const files = [
  { name: 'Budget.csv', size: 31 },
  { name: 'Readme.txt', size: 8 },
  { name: 'Sunset.bmp', size: 480 }
];

export function Default() {
  const [sort, setSort] = useState<TableSort<'name' | 'size'>>({
    column: 'name',
    direction: 'asc'
  });
  const sorted = files.toSorted((a, b) => {
    const order =
      sort.column === 'size' ? a.size - b.size : a.name.localeCompare(b.name);
    return sort.direction === 'asc' ? order : -order;
  });
  return (
    <Table aria-label='Files'>
      <TableHead>
        <TableRow>
          <TableHeadCell
            scope='col'
            sort={sort.column === 'name' ? sort.direction : null}
            onSort={() => setSort(current => nextTableSort('name', current))}
          >
            Name
          </TableHeadCell>
          <TableHeadCell
            scope='col'
            sort={sort.column === 'size' ? sort.direction : null}
            onSort={() => setSort(current => nextTableSort('size', current))}
          >
            Size
          </TableHeadCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {sorted.map(({ name, size }) => (
          <TableRow key={name}>
            <TableDataCell>{name}</TableDataCell>
            <TableDataCell
              style={{ textAlign: 'end', fontVariantNumeric: 'tabular-nums' }}
            >
              {size} KB
            </TableDataCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
