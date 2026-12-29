import { fireEvent, within } from '@testing-library/react';

import { mountTable } from './dom';

it('reports sorting, keeps header focus and leaves row order to the app', () => {
  const form = document.createElement('form');
  document.body.append(form);
  const onSort = vi.fn();
  const options = {
    ariaLabel: 'Files',
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'size', label: 'Size', disabled: true },
      { key: 'notes', label: 'Notes', sortable: false }
    ],
    rows: [{ name: 'a.txt', size: 0, notes: '<em>Draft</em>' }],
    onSort
  };
  const table = mountTable(form, options);
  const ui = within(form);
  expect(ui.getByRole('table', { name: 'Files' })).toHaveClass('kit95-table');
  const name = ui.getByRole('button', { name: 'Name' });
  expect(name).toHaveAttribute('type', 'button');
  expect(ui.getByRole('button', { name: 'Size' })).toBeDisabled();
  expect(ui.queryByRole('button', { name: 'Notes' })).toBeNull();
  expect(ui.getByRole('cell', { name: '0' })).toHaveClass('kit95-table-cell');
  expect(ui.getByRole('cell', { name: '<em>Draft</em>' })).toBeInTheDocument();
  name.focus();
  name.click();
  expect(onSort).toHaveBeenCalledWith({ column: 'name', direction: 'asc' });
  const next = vi.fn();
  table.update({
    ...options,
    sort: { column: 'name', direction: 'asc' },
    onSort: next,
    columns: options.columns.toReversed()
  });
  expect(name).toHaveFocus();
  expect(name.closest('th')).toHaveAttribute('aria-sort', 'ascending');
  name.click();
  expect(next).toHaveBeenCalledWith({ column: 'name', direction: 'desc' });
  table.update({ ...options, rows: [], emptyText: 'No files' });
  expect(name.closest('th')).not.toHaveAttribute('aria-sort');
  expect(ui.getByRole('cell', { name: 'No files' })).toHaveAttribute(
    'colspan',
    '3'
  );
  table.destroy();
  name.click();
  table.update(options);
  expect(onSort).toHaveBeenCalledTimes(1);
  expect(form).toBeEmptyDOMElement();
  form.remove();
});

it('keeps a custom control and its draft when rows change order', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const editor = document.createElement('input');
  const options = {
    ariaLabel: 'Files',
    columns: [{ key: 'name', label: 'Name' }],
    rows: [{ name: editor }, { name: 'Second' }]
  };
  const table = mountTable(host, options);
  editor.focus();
  editor.value = 'Draft';
  table.update({ ...options, rows: options.rows.toReversed() });
  expect(editor).toHaveFocus();
  expect(editor.value).toBe('Draft');
  expect(host.querySelector('tbody tr:last-child input')).toBe(editor);
  table.destroy();
  host.remove();
});

it('allows a custom heading beside a sort button and honors disabled handlers', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = 'Choose files';
  const handler = vi.fn();
  const onSort = vi.fn();
  const onClick = vi.fn();
  const onTouchStart = vi.fn();
  const ref = vi.fn();
  const head = { current: null };
  const names = {
    key: 'name',
    label: control,
    ref: head,
    onClick,
    onTouchStart
  };
  const size = { key: 'size', label: 'Size', onSort: handler, onClick };
  const options = {
    ref,
    caption: 'Files',
    columns: [names, size],
    rows: [],
    onSort
  };
  const table = mountTable(host, options);
  const ui = within(host);
  const grid = ui.getByRole('table', { name: 'Files' });
  expect(ref).toHaveBeenCalledWith(grid);
  const heading = ui.getByRole('columnheader', { name: 'Choose files' });
  expect(head.current).toBe(heading);
  expect(ui.getAllByRole('button')).toHaveLength(2);
  control.click();
  expect(onClick).toHaveBeenCalledOnce();
  fireEvent.touchStart(heading);
  expect(onTouchStart).toHaveBeenCalledOnce();
  const sort = ui.getByRole('button', { name: 'Size' });
  sort.click();
  expect(handler).toHaveBeenCalledWith({ column: 'size', direction: 'asc' });
  expect(onClick).toHaveBeenCalledTimes(2);
  expect(onSort).not.toHaveBeenCalled();
  control.focus();
  table.update({ ...options, columns: [size, { ...names, disabled: true }] });
  expect(control).toHaveFocus();
  control.click();
  fireEvent.touchStart(heading);
  expect(onClick).toHaveBeenCalledTimes(2);
  expect(onTouchStart).toHaveBeenCalledOnce();
  expect(ref).toHaveBeenCalledOnce();
  table.update({ rows: [], columns: [] });
  expect(head.current).toBeNull();
  expect(ref).toHaveBeenLastCalledWith(null);
  expect(grid.querySelector('caption')).toBeNull();
  sort.click();
  expect(handler).toHaveBeenCalledOnce();
  table.destroy();
  host.remove();
});

it('applies spans and native attributes and resets reused rows and cells', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onClick = vi.fn();
  const onFocus = vi.fn();
  const ref = { current: null };
  const editor = document.createElement('input');
  const columns = [
    { key: 'name', label: 'Name', id: 'name' },
    { key: 'size', label: 'Size', id: 'size', style: { padding: 20 } },
    { key: 'details', label: 'Details', id: 'details' }
  ];
  const table = mountTable(host, {
    columns,
    ariaLabel: 'Documents',
    onFocus,
    bodyProps: { 'data-kit95-theme': 'matrix' },
    rowProps: (_, index) => ({ 'data-position': index, className: 'file' }),
    rows: [
      {
        name: {
          children: 'Proof.pdf',
          headers: 'name',
          rowSpan: 2,
          onClick,
          ref
        },
        size: { children: [32, ' KB'], colSpan: 2, style: { textAlign: 'end' } }
      },
      { size: 0, details: editor }
    ]
  });
  const ui = within(host);
  const name = ui.getByRole('cell', { name: 'Proof.pdf' });
  expect(ref.current).toBe(name);
  name.click();
  expect(onClick).toHaveBeenCalledOnce();
  expect(name).toHaveAttribute('headers', 'name');
  expect(name).toHaveAttribute('rowspan', '2');
  expect(name.closest('tr')).toHaveClass('kit95-table-row', 'file');
  expect(name.closest('tr')).toHaveAttribute('data-position', '0');
  expect(name.closest('tbody')).toHaveAttribute('data-kit95-theme', 'matrix');
  const size = ui.getByRole('cell', { name: '32 KB' });
  expect(size).toHaveAttribute('colspan', '2');
  expect(size).toHaveStyle({ 'text-align': 'end' });
  expect(ui.getByRole('columnheader', { name: 'Size' })).toHaveStyle({
    padding: '20px'
  });
  expect(ui.getAllByRole('cell')).toHaveLength(4);
  editor.focus();
  expect(onFocus).toHaveBeenCalledOnce();
  table.update({
    columns,
    rows: [{ name: 'Single', size: 0, details: editor }]
  });
  expect(editor).toHaveFocus();
  expect(ref.current).toBeNull();
  expect(name).toHaveTextContent('Single');
  expect(name).not.toHaveAttribute('headers');
  expect(name).not.toHaveAttribute('rowspan');
  expect(name.closest('tr')).not.toHaveClass('file');
  expect(name.closest('tr')).not.toHaveAttribute('data-position');
  expect(name.closest('tbody')).not.toHaveAttribute('data-kit95-theme');
  expect(size).not.toHaveAttribute('colspan');
  expect(size).not.toHaveAttribute('style');
  name.click();
  expect(onClick).toHaveBeenCalledOnce();
  table.destroy();
  host.remove();
});

it('releases displaced refs before reporting the new row order', () => {
  const host = document.createElement('div');
  const ref = { current: null };
  const old = vi.fn();
  const rows = [
    { name: { children: 'A', ref: old } },
    { name: { children: 'B', ref } }
  ];
  const options = { columns: [{ key: 'name', label: 'Name' }], rows };
  const table = mountTable(host, options);
  table.update({ ...options, rows: rows.toReversed() });
  expect(ref.current).toBe(within(host).getByText('B'));
  expect(old).toHaveBeenNthCalledWith(2, null);
  expect(old).toHaveBeenLastCalledWith(within(host).getByText('A'));
  table.destroy();
  expect(ref.current).toBeNull();
  expect(old).toHaveBeenLastCalledWith(null);
});

it('moves a supplied text node without overwriting it as a different row renders', () => {
  const host = document.createElement('div');
  const title = document.createTextNode('Original');
  const options = {
    columns: [{ key: 'name', label: 'Name' }],
    rows: [{ name: title }, { name: 'Second' }]
  };
  const table = mountTable(host, options);
  table.update({ ...options, rows: options.rows.toReversed() });
  const cells = host.querySelectorAll('td');
  expect(cells[0]).toHaveTextContent('Second');
  expect(cells[1]?.firstChild).toBe(title);
  expect(title.data).toBe('Original');
  table.destroy();
});

it('reads in-place edits without replacing the focused cell or skipping rich updates', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const input = document.createElement('input');
  input.value = 'Draft';
  const columns = ['id', 'name', 'status'].map(key => ({ key, label: key }));
  const status = { children: 'Open', onClick: vi.fn() };
  const data = { id: 1, name: input, status };
  const rows = [data];
  const table = mountTable(host, { columns, rows });
  input.focus();
  input.setSelectionRange(1, 3);
  data.id = 2;
  status.children = 'Done';
  const original = status.onClick;
  status.onClick = vi.fn();
  table.update({ columns, rows });
  const cells = host.querySelectorAll('td');
  expect(cells[0]).toHaveTextContent('2');
  expect(cells[2]).toHaveTextContent('Done');
  cells[2]?.click();
  expect(status.onClick).toHaveBeenCalledOnce();
  expect(original).not.toHaveBeenCalled();
  expect(input).toHaveFocus();
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3]);
  table.destroy();
  host.remove();
});

it('invalidates cached cells when spans change, columns shrink or rows come back', () => {
  const host = document.createElement('div');
  const columns = ['name', 'size', 'status'].map(key => ({ key, label: key }));
  const row = { name: 'Draft', size: 0, status: 'Open' };
  const rows = [row, row];
  const table = mountTable(host, { columns, rows });
  const values = () =>
    Array.from(host.querySelectorAll('td'), cell => cell.textContent);
  table.update({
    columns,
    rows: [
      { name: { children: 'Draft', rowSpan: 2, colSpan: 2 }, status: 'Open' },
      row
    ]
  });
  expect(values()).toEqual(['Draft', 'Open', 'Open']);
  table.update({ columns: columns.slice(0, 1), rows: [row] });
  expect(values()).toEqual(['Draft']);
  expect(host.querySelector('td')).not.toHaveAttribute('rowspan');
  table.update({ columns, rows });
  expect(values()).toEqual(['Draft', '0', 'Open', 'Draft', '0', 'Open']);
  table.update({ columns, rows: [], emptyText: 'Empty' });
  expect(values()).toEqual(['Empty']);
  table.update({ columns, rows: [row] });
  expect(values()).toEqual(['Draft', '0', 'Open']);
  table.destroy();
});

it.each([0, 1])(
  'preserves a cached text value adopted from column %i',
  source => {
    const host = document.createElement('div');
    const columns = ['a', 'b'].map(key => ({ key, label: key }));
    const rows = [{ a: 'X', b: 'Y' }];
    const table = mountTable(host, { columns, rows });
    const text = host.querySelectorAll('td')[source]?.firstChild;
    if (!text) throw new Error('Missing cell text');
    const row =
      source === 0 ? { a: 'X', b: { children: text } } : { a: text, b: 'Y' };
    table.update({ columns, rows: [row] });
    const cells = host.querySelectorAll('td');
    expect(cells[1 - source]?.firstChild).toBe(text);
    expect(cells[source]?.textContent).toBe(source === 0 ? 'X' : 'Y');
    table.destroy();
  }
);
