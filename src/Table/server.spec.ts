import { within } from '@testing-library/react';

import { mountTable } from './dom';
import {
  renderTable,
  type ServerTableOptions,
  type ServerTableSectionsOptions
} from './server';

function preview(options: ServerTableOptions | ServerTableSectionsOptions) {
  const host = document.createElement('form');
  host.innerHTML = renderTable(options);
  return host;
}

it('prints the same grouped report as the DOM mount', () => {
  const report = {
    caption: ['Disk ', 'usage'],
    captionProps: { id: 'report' },
    columnGroups: [{ span: 1 }, { span: 2 }],
    head: {
      rows: [
        {
          cells: [
            { key: 'name', label: 'Drive', rowSpan: 2 },
            {
              key: 'space',
              label: 'Space',
              id: 'space',
              scope: 'colgroup',
              colSpan: 2
            }
          ]
        },
        {
          cells: [
            { key: 'used', label: 'Used', headers: 'space' },
            { key: 'free', label: 'Free' }
          ]
        }
      ]
    },
    bodies: [
      { rows: [{ cells: [{ scope: 'row', children: 'C' }, 120, 10] }] },
      {
        ariaLabel: 'Removable',
        rows: [
          { cells: [{ scope: 'rowgroup', rowSpan: 0, children: 'D' }, 3, 5] }
        ]
      }
    ],
    foot: { rows: [{ cells: [{ scope: 'row', children: 'Total' }, 123, 15] }] },
    sort: { column: 'used', direction: 'desc' }
  } as const;
  const form = preview(report);
  const target = document.createElement('div');
  const view = mountTable(target, report);
  target.normalize();
  expect(form.firstChild?.isEqualNode(target.firstChild)).toBe(true);
  const ui = within(form);
  expect(ui.getByRole('table', { name: 'Disk usage' })).toHaveClass(
    'kit95-table'
  );
  expect(ui.getByRole('columnheader', { name: 'Used' })).toHaveAttribute(
    'aria-sort',
    'descending'
  );
  expect(ui.queryByRole('button')).toBeNull();
  view.destroy();
});

it('honors spans, literal text and empty rows in a column table', () => {
  const columns = ['a', 'b', 'c'].map(key => ({ key, label: key }));
  const options = {
    columns,
    bodyProps: { className: 'files' },
    rowProps: (_: unknown, i: number) => ({ title: 'Row ' + i }),
    rows: [
      {
        a: { scope: 'row', rowSpan: 0, children: 'Team' },
        b: { colSpan: 2, children: ['Name', ' and size'] }
      },
      { b: '<strong>Draft</strong>', c: 0 },
      { b: 'Final', c: null }
    ]
  } as const;
  const form = preview(options);
  const target = document.createElement('div');
  const view = mountTable(target, options);
  target.normalize();
  expect(form.firstChild?.isEqualNode(target.firstChild)).toBe(true);
  expect(form.querySelectorAll('tbody td')).toHaveLength(5);
  expect(form.querySelector('strong')).toBeNull();
  expect(form.querySelector('tbody tr:last-child')).toHaveAttribute(
    'title',
    'Row 2'
  );
  const empty = preview({ columns, rows: [], emptyText: 'No files' });
  expect(within(empty).getByRole('cell', { name: 'No files' })).toHaveAttribute(
    'colspan',
    '3'
  );
  view.destroy();
});

it('names only requested submit buttons and submits the next direction', () => {
  const column = 'amount & "tax"';
  const form = preview({
    caption: 'Items',
    columns: [
      { key: column, label: 'Amount' },
      { key: 'cost', label: 'Cost' },
      { key: 'id', label: 'ID', sortable: false },
      { key: 'hidden', label: 'Hidden', disabled: true },
      { key: 'notes', label: 'Notes' }
    ],
    rows: [],
    sort: { column, direction: 'asc' },
    sortButton(next) {
      if (next.column === 'notes') return;
      return { name: 'sort', value: JSON.stringify(next) };
    }
  });
  const ui = within(form);
  expect(ui.getAllByRole('button')).toHaveLength(3);
  const button = ui.getByRole<HTMLButtonElement>('button', { name: 'Amount' });
  expect(button.type).toBe('submit');
  expect(new FormData(form, button).get('sort')).toBe(
    JSON.stringify({ column, direction: 'desc' })
  );
  const cost = ui.getByRole<HTMLButtonElement>('button', { name: 'Cost' });
  expect(new FormData(form, cost).get('sort')).toBe(
    JSON.stringify({ column: 'cost', direction: 'asc' })
  );
  expect(ui.getByRole('button', { name: 'Hidden' })).toBeDisabled();
  expect(form.querySelectorAll('[aria-sort]')).toHaveLength(1);
});

it('escapes labels and form attributes, and ignores inherited data keys', () => {
  const label = '<b>" & </b>';
  const form = preview({
    caption: label,
    columns: [{ key: 'constructor', label, title: label }],
    rows: [{}],
    sortButton: () => ({ name: label, value: label, form: label })
  });
  const button = within(form).getByRole('button', { name: label });
  for (const key of ['name', 'value', 'form'])
    expect(button).toHaveAttribute(key, label);
  expect(form.querySelector('b')).toBeNull();
  expect(form.querySelector('td')).toBeEmptyDOMElement();
});

it('rejects duplicate header keys and unnamed sort buttons', () => {
  const column = { key: 'name', label: 'Name' };
  const row = { cells: [column] };
  expect(() => renderTable({ head: { rows: [row, row] }, bodies: [] })).toThrow(
    /unique column keys/
  );
  expect(() =>
    renderTable({
      columns: [column],
      rows: [],
      sortButton: () => ({ name: '', value: 'name' })
    })
  ).toThrow(/needs a name/);
});
