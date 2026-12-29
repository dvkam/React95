import { fireEvent, within } from '@testing-library/react';

import { mountTable, type TableSectionsOptions } from './dom';

it('keeps grouped headers, row headers and totals in their native sections', () => {
  const host = document.createElement('div');
  const onSort = vi.fn();
  const caption = { current: null };
  const cellClick = vi.fn();
  const rowFocus = vi.fn();
  const options: TableSectionsOptions = {
    caption: 'Disk use',
    captionProps: { id: 'title', ref: caption },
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
              colSpan: 2,
              sortable: false
            }
          ]
        },
        {
          cells: [
            { key: 'used', label: 'Used', headers: 'space', id: 'used' },
            { key: 'free', label: 'Free', disabled: true }
          ]
        }
      ]
    },
    bodies: [
      {
        rows: [
          {
            cells: [
              { children: 'C', id: 'drive', scope: 'row' },
              {
                children: 120,
                headers: 'drive space used',
                onClick: cellClick
              },
              10
            ]
          }
        ]
      },
      {
        'aria-label': 'Removable',
        rows: [
          {
            onFocus: rowFocus,
            cells: [{ children: 'D', scope: 'rowgroup', rowSpan: 0 }, 3, 5]
          }
        ]
      }
    ],
    foot: {
      rows: [{ cells: [{ children: 'Total', scope: 'row' }, 123, 15] }]
    },
    sort: { column: 'used', direction: 'asc' },
    onSort
  };
  const control = mountTable(host, options);
  const ui = within(host);
  const table = ui.getByRole('table', { name: 'Disk use' });
  expect(Array.from(table.children, part => part.localName)).toEqual([
    'caption',
    'colgroup',
    'colgroup',
    'thead',
    'tbody',
    'tbody',
    'tfoot'
  ]);
  expect(caption.current).toBe(table.querySelector('#title'));
  expect(table.querySelector('colgroup + colgroup')).toHaveAttribute(
    'span',
    '2'
  );
  expect(ui.getByRole('columnheader', { name: 'Drive' })).toHaveAttribute(
    'rowspan',
    '2'
  );
  const group = ui.getByText('Space').closest('th');
  expect(group).toHaveAttribute('scope', 'colgroup');
  expect(group).toHaveAttribute('colspan', '2');
  expect(ui.queryByRole('button', { name: 'Space' })).toBeNull();
  const size = ui.getByRole('button', { name: 'Used' });
  expect(size.closest('th')).toHaveAttribute('aria-sort', 'ascending');
  expect(size.closest('th')).toHaveAttribute('headers', 'space');
  size.click();
  expect(onSort).toHaveBeenCalledWith({ column: 'used', direction: 'desc' });
  expect(ui.getByRole('button', { name: 'Free' })).toBeDisabled();
  expect(ui.getByRole('rowheader', { name: 'C' })).toHaveAttribute(
    'id',
    'drive'
  );
  const used = ui.getByRole('cell', { name: '120' });
  expect(used).toHaveAttribute('headers', 'drive space used');
  used.click();
  expect(cellClick).toHaveBeenCalledOnce();
  const second = ui.getByRole('rowgroup', { name: 'Removable' });
  expect(second.querySelector('th')).toHaveAttribute('scope', 'rowgroup');
  expect(second.querySelector('th')).toHaveAttribute('rowspan', '0');
  fireEvent.focusIn(within(second).getByText('D'));
  expect(rowFocus).toHaveBeenCalledOnce();
  expect(
    ui.getByRole('rowheader', { name: 'Total' }).closest('tfoot')
  ).toHaveClass('kit95-table-foot');
  control.destroy();
  expect(caption.current).toBeNull();
  used.click();
  expect(cellClick).toHaveBeenCalledOnce();
});

it('moves sort buttons between rows and preserves a draft as a cell changes role', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const editor = document.createElement('input');
  editor.value = 'Draft';
  const sort = vi.fn();
  const before = vi.fn();
  const ref = { current: null };
  const name = { key: 'name', label: 'Name' };
  const size = { key: 'size', label: 'Size' };
  const table = mountTable(host, {
    columns: [name, size],
    rows: [{ name: { children: editor, ref, onClick: before }, size: 2 }],
    onSort: sort
  });
  const button = within(host).getByRole('button', { name: 'Name' });
  const cell = host.querySelector('td');
  button.focus();
  const after = vi.fn();
  const sections: TableSectionsOptions = {
    head: { rows: [{ cells: [{ ...size, rowSpan: 2 }] }, { cells: [name] }] },
    bodies: [
      { rows: [{ cells: [{ scope: 'row', children: editor, ref }, 2] }] }
    ],
    onSort: after
  };
  table.update(sections);
  expect(button).toHaveFocus();
  expect(button.closest('tr')).toBe(host.querySelector('thead tr:last-child'));
  button.click();
  expect(after).toHaveBeenCalledWith({ column: 'name', direction: 'asc' });
  expect(sort).not.toHaveBeenCalled();
  expect(ref.current).toBe(editor.closest('th'));
  cell?.click();
  expect(before).not.toHaveBeenCalled();

  editor.focus();
  editor.setSelectionRange(1, 3);
  table.update({
    columns: [name, size],
    rows: [{ name: editor, size: 2 }]
  });
  expect(ref.current).toBeNull();
  expect(editor.closest('td')).toHaveClass('kit95-table-cell');
  expect(editor).toHaveFocus();
  expect(editor.value).toBe('Draft');
  expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 3]);
  expect(host.querySelector('[rowspan]')).toBeNull();
  expect(host.querySelectorAll('thead tr')).toHaveLength(1);
  button.click();
  expect(after).toHaveBeenCalledOnce();
  table.destroy();
  host.remove();
});

it('releases handlers and refs when the app removes or replaces a section', () => {
  const host = document.createElement('div');
  const click = vi.fn();
  const section = { current: null };
  const total = { current: null };
  const row = { current: null };
  const button = document.createElement('button');
  const options: TableSectionsOptions = {
    caption: 'Files',
    captionProps: { onClick: click, title: 'Details' },
    head: { rows: [{ cells: [{ key: 'file', label: 'File' }] }] },
    columnGroups: [{ span: 2, onClick: click }],
    bodies: [
      { rows: [] },
      { rows: [{ ref: row, cells: ['Old'] }], ref: section, onClick: click }
    ],
    foot: {
      rows: [
        {
          cells: [{ children: button, ref: total, colSpan: 2, onClick: click }]
        }
      ]
    }
  };
  const control = mountTable(host, options);
  const caption = host.querySelector('caption');
  const group = host.querySelector('colgroup');
  const old = within(host).getByText('Old');
  expect(section.current).toBe(old.closest('tbody'));
  expect(row.current).toBe(old.closest('tr'));
  expect(total.current).toBe(button.closest('td'));
  control.update({ bodies: [] });
  expect(host.querySelector('table')).toBeEmptyDOMElement();
  expect([row.current, section.current, total.current]).toEqual([
    null,
    null,
    null
  ]);
  caption?.click();
  group?.click();
  old.click();
  button.click();
  expect(click).not.toHaveBeenCalled();
  control.update({
    caption: 'New files',
    bodies: [{ rows: [{ cells: [button] }] }]
  });
  expect(host.querySelector('caption')).not.toHaveAttribute('title');
  expect(button.closest('td')).not.toHaveAttribute('colspan');
  control.destroy();
});

it('rejects repeated header keys before replacing any section', () => {
  const host = document.createElement('div');
  const control = mountTable(host, {
    columns: [],
    rows: [],
    emptyText: 'Empty'
  });
  const row = { cells: [{ key: 'bytes', label: 'Bytes' }] };
  expect(() =>
    control.update({ head: { rows: [row, row] }, bodies: [] })
  ).toThrow(/unique column keys/);
  expect(host).toHaveTextContent('Empty');
  control.destroy();
});

it('reads row properties and handlers declared on a prototype', () => {
  const host = document.createElement('div');
  const clicked = vi.fn();
  class FileRow {
    [key: `aria-${string}` | `data-${string}`]: string | undefined;
    cells = ['Report'];

    get title() {
      return 'File details';
    }

    onClick() {
      clicked();
    }
  }
  const row = new FileRow();
  const control = mountTable(host, {
    columns: [{ key: 'name', label: 'Name' }],
    headerRowProps: row,
    rows: []
  });
  const ui = within(host);
  const heading = ui.getByRole('row');
  expect(heading).toHaveAttribute('title', 'File details');
  heading.click();
  control.update({ bodies: [{ rows: [row] }] });
  const body = ui.getByRole('row');
  expect(body).toHaveAttribute('title', 'File details');
  body.click();
  expect(clicked).toHaveBeenCalledTimes(2);
  control.destroy();
});
