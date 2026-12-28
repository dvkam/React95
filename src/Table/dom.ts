import { createControlElements, setText } from '../common/controlElements';
import { getTableSortAttributes, nextTableSort, type TableSort } from './core';

export type TableColumn = {
  key: string;
  label: string;
  sortable?: boolean;
  disabled?: boolean;
};

export type TableOptions = {
  ariaLabel: string;
  columns: readonly TableColumn[];
  rows: readonly Readonly<
    Record<string, string | number | HTMLElement | null>
  >[];
  className?: string;
  dir?: 'ltr' | 'rtl';
  emptyText?: string;
  sort?: TableSort<string> | null;
  onSort?: (sort: TableSort<string>) => void;
};

export function mountTable(host: HTMLElement, options: TableOptions) {
  const { el } = createControlElements(host.ownerDocument);
  const frame = el('div', 'kit95-table-frame');
  const table = el('table');
  const head = el('thead', 'kit95-table-head');
  const header = el('tr', 'kit95-table-row');
  const body = el('tbody', 'kit95-table-body');
  const emptyRow = el('tr', 'kit95-table-row');
  const emptyCell = el('td', 'kit95-table-cell');
  emptyRow.append(emptyCell);
  frame.append(table);
  table.append(head, body);
  head.append(header);
  let current = options;
  let destroyed = false;

  function createHeading(key: string) {
    const cell = el('th', 'kit95-table-heading');
    cell.scope = 'col';
    const plain = el('div');
    const button = el('button', 'kit95-table-sort');
    button.type = 'button';
    const label = host.ownerDocument.createTextNode('');
    const arrow = el('span');
    arrow.setAttribute('aria-hidden', 'true');
    button.append(label, arrow);
    button.onclick = () => {
      if (cell.contains(button) && !button.disabled)
        current.onSort?.(nextTableSort(key, current.sort));
    };
    return { cell, button, plain, label, arrow };
  }
  const headings = new Map<string, ReturnType<typeof createHeading>>();

  function update(next: TableOptions) {
    if (destroyed) return;
    const keys = new Set(next.columns.map(column => column.key));
    if (keys.size !== next.columns.length)
      throw new Error('Table requires unique column keys.');
    current = next;
    const active = table.querySelector<HTMLElement>(':focus');
    table.className = next.className
      ? 'kit95-table ' + next.className
      : 'kit95-table';
    table.setAttribute('aria-label', next.ariaLabel);
    if (next.dir) table.dir = next.dir;
    else table.removeAttribute('dir');

    for (const [key, record] of headings) {
      if (keys.has(key)) continue;
      record.button.onclick = null;
      record.cell.remove();
      headings.delete(key);
    }
    next.columns.forEach((column, index) => {
      const record = headings.get(column.key) ?? createHeading(column.key);
      headings.set(column.key, record);
      const { cell, button, plain, label, arrow } = record;
      const direction =
        column.key === next.sort?.column ? next.sort.direction : null;
      const sort = getTableSortAttributes(direction)['aria-sort'];
      if (sort) cell.setAttribute('aria-sort', sort);
      else cell.removeAttribute('aria-sort');
      cell.setAttribute('aria-disabled', String(Boolean(column.disabled)));
      if (next.onSort && column.sortable !== false) {
        button.disabled = Boolean(column.disabled);
        label.data = column.label;
        setText(
          arrow,
          direction === 'asc' ? '▲' : direction === 'desc' ? '▼' : '↕'
        );
        if (cell.firstChild !== button) cell.replaceChildren(button);
      } else {
        setText(plain, column.label);
        if (cell.firstChild !== plain) cell.replaceChildren(plain);
      }
      const before = header.children.item(index);
      if (before !== cell) header.insertBefore(cell, before);
    });

    emptyRow.remove();
    while (body.rows.length > next.rows.length) body.deleteRow(-1);
    next.rows.forEach((data, index) => {
      const row = body.rows.item(index) ?? body.insertRow();
      row.className = 'kit95-table-row';
      while (row.cells.length > next.columns.length) row.deleteCell(-1);
      next.columns.forEach(({ key }, i) => {
        const cell = row.cells.item(i) ?? row.insertCell();
        cell.className = 'kit95-table-cell';
        const value = Object.hasOwn(data, key) ? data[key] : null;
        if (value && typeof value === 'object') {
          if (cell.firstChild !== value) cell.replaceChildren(value);
        } else {
          const text = String(value ?? '');
          if (cell.firstElementChild || cell.textContent !== text)
            cell.replaceChildren(text);
        }
      });
    });
    if (!next.rows.length && next.emptyText !== undefined) {
      emptyCell.colSpan = Math.max(1, next.columns.length);
      setText(emptyCell, next.emptyText);
      body.append(emptyRow);
    }
    if (active && table.contains(active) && !active.matches(':focus'))
      active.focus();
  }

  update(options);
  host.append(frame);
  return {
    update,
    destroy() {
      destroyed = true;
      for (const { button } of headings.values()) button.onclick = null;
      headings.clear();
      frame.remove();
    }
  };
}
