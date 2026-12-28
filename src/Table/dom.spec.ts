import { within } from '@testing-library/react';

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
