import { createControlElements, setText } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import {
  asChildren,
  attribute,
  clearHandlers,
  frame,
  nativeAttributes,
  setChildren,
  type Content,
  type NativeOptions
} from '../common/native';
import { getTableSortAttributes, nextTableSort, type TableSort } from './core';

export type { TableSort, TableSortDirection } from './core';

type Part<T extends HTMLElement> = NativeOptions & { ref?: ElementRef<T> };
type SortHandler = (sort: TableSort<string>) => void;

export type TableColumn = Part<HTMLTableCellElement> & {
  key: string;
  label: Content | readonly Content[];
  sortable?: boolean;
  disabled?: boolean;
  scope?: 'col' | 'colgroup' | 'row' | 'rowgroup';
  onSort?: SortHandler;
};

export type TableCellOptions = Part<HTMLTableCellElement> & {
  children?: Content | readonly Content[];
  colSpan?: number;
  rowSpan?: number;
  headers?: string;
};

export type TableRowData = Readonly<
  Record<string, Content | TableCellOptions | null>
>;

export type TableOptions = Part<HTMLTableElement> & {
  columns: readonly TableColumn[];
  rows: readonly TableRowData[];
  caption?: Content | readonly Content[];
  headProps?: Part<HTMLTableSectionElement>;
  bodyProps?: Part<HTMLTableSectionElement>;
  headerRowProps?: Part<HTMLTableRowElement>;
  rowProps?: (data: TableRowData, index: number) => Part<HTMLTableRowElement>;
  emptyText?: string;
  sort?: TableSort<string> | null;
  onSort?: SortHandler;
};

export function mountTable(host: HTMLElement, options: TableOptions) {
  const { el } = createControlElements(host.ownerDocument);
  const wrapper = el('div', 'kit95-table-frame');
  const table = el('table');
  const caption = el('caption');
  const head = el('thead', 'kit95-table-head');
  const header = el('tr', 'kit95-table-row');
  const body = el('tbody', 'kit95-table-body');
  const emptyRow = el('tr', 'kit95-table-row');
  const emptyCell = el('td', 'kit95-table-cell');
  emptyRow.append(emptyCell);
  wrapper.append(table);
  table.append(head, body);
  head.append(header);
  let destroyed = false;
  let revision = 0;

  function createHeading() {
    const cell = el('th', 'kit95-table-heading');
    const plain = el('div');
    const button = el('button', 'kit95-table-sort');
    button.type = 'button';
    const arrow = el('span');
    arrow.setAttribute('aria-hidden', 'true');
    function destroy() {
      button.onclick = null;
      cell.remove();
    }
    return { cell, button, plain, arrow, destroy };
  }
  const headings = new Map<string, ReturnType<typeof createHeading>>();
  const rows: {
    row: HTMLTableRowElement;
    values: (string | number | null | undefined)[];
  }[] = [];
  const styled = new Set<HTMLElement>();
  const bindings = new Map<
    HTMLElement,
    { ref: unknown; release: () => void }
  >();

  function update(next: TableOptions) {
    if (destroyed) return;
    const keys = new Set(next.columns.map(column => column.key));
    if (keys.size !== next.columns.length)
      throw new Error('Table requires unique column keys.');
    const version = ++revision;
    const active = table.querySelector<HTMLElement>(':focus');
    const stale = new Set(bindings.keys());
    const pending: (() => void)[] = [];

    function part<T extends HTMLElement>(
      node: T,
      base: string,
      props?: Part<T>
    ) {
      if (!props && !styled.delete(node)) {
        if (!node.className) node.setAttribute('class', base);
        return;
      }
      frame(node, base, props ?? {});
      nativeAttributes(node, props ?? {});
      if (props) styled.add(node);
      const ref = props?.ref;
      if (!ref) return;
      if (bindings.get(node)?.ref === ref) stale.delete(node);
      else
        pending.push(() => {
          const bind = createRefBinding<T>();
          bindings.set(node, { ref, release: bind });
          bind(ref, node);
        });
    }

    part(table, 'kit95-table', next);
    part(head, 'kit95-table-head', next.headProps);
    part(header, 'kit95-table-row', next.headerRowProps);
    part(body, 'kit95-table-body', next.bodyProps);
    setChildren(caption, next.caption);
    if (next.caption === undefined) caption.remove();
    else if (!caption.parentNode) table.prepend(caption);

    for (const [key, record] of headings) {
      if (keys.has(key)) continue;
      record.destroy();
      headings.delete(key);
    }
    next.columns.forEach((column, index) => {
      const record = headings.get(column.key) ?? createHeading();
      headings.set(column.key, record);
      const { cell, button, plain, arrow } = record;
      const { onClick: _click, onTouchStart: _touch, ...passive } = column;
      part(cell, 'kit95-table-heading', column.disabled ? passive : column);
      cell.scope = column.scope ?? 'col';
      const direction =
        column.key === next.sort?.column ? next.sort.direction : null;
      attribute(
        cell,
        'aria-sort',
        getTableSortAttributes(direction)['aria-sort']
      );
      attribute(cell, 'aria-disabled', Boolean(column.disabled));
      const onSort = column.onSort ?? next.onSort;
      // Do not wrap a custom header control in a second button.
      const sortable =
        column.sortable ??
        (column.onSort !== undefined || typeof column.label !== 'object');
      if (onSort && sortable) {
        button.disabled = Boolean(column.disabled);
        button.onclick = () => {
          if (!button.disabled) onSort(nextTableSort(column.key, next.sort));
        };
        setText(
          arrow,
          direction === 'asc' ? '▲' : direction === 'desc' ? '▼' : '↕'
        );
        setChildren(button, [...asChildren(column.label), arrow]);
        if (cell.firstChild !== button) cell.replaceChildren(button);
      } else {
        button.onclick = null;
        setChildren(plain, column.label);
        if (cell.firstChild !== plain) cell.replaceChildren(plain);
      }
      const before = header.children.item(index);
      if (before !== cell) header.insertBefore(cell, before);
    });

    emptyRow.remove();
    while (rows.length > next.rows.length) rows.pop()?.row.remove();
    // Each entry is the first row that can use this column after a span.
    const available = Array.from({ length: next.columns.length }, () => 0);
    next.rows.forEach((data, index) => {
      const record = rows[index] ?? {
        row: el('tr', 'kit95-table-row'),
        values: []
      };
      const { row, values } = record;
      if (next.rowProps || styled.has(row))
        part(row, 'kit95-table-row', next.rowProps?.(data, index));
      let count = 0;
      next.columns.forEach(({ key }, i) => {
        if ((available[i] ?? 0) > index) return;
        const column = count++;
        const value = Object.hasOwn(data, key) ? data[key] : null;
        // Compare primitive values by position. Rows can change in place and
        // rich cells still need to refresh refs, spans and event handlers.
        if (value !== undefined && values[column] === value) return;
        const cell = row.cells.item(column) ?? el('td', 'kit95-table-cell');
        if (!cell.parentNode) row.append(cell);
        values[column] = value && typeof value === 'object' ? undefined : value;
        if (value && typeof value === 'object' && !('nodeType' in value)) {
          part(cell, 'kit95-table-cell', value);
          attribute(cell, 'colspan', value.colSpan);
          attribute(cell, 'rowspan', value.rowSpan);
          attribute(cell, 'headers', value.headers);
          available.fill(
            index + (cell.rowSpan || next.rows.length),
            i,
            i + cell.colSpan
          );
          setChildren(cell, value.children);
        } else {
          if (styled.has(cell)) {
            cell.removeAttribute('colspan');
            cell.removeAttribute('rowspan');
            cell.removeAttribute('headers');
            part(cell, 'kit95-table-cell');
          }
          setChildren(cell, value ?? undefined);
        }
      });
      while (values.length > count) {
        values.pop();
        row.deleteCell(-1);
      }
      if (!rows[index]) {
        rows.push(record);
        body.append(row);
      }
    });
    if (!next.rows.length && next.emptyText !== undefined) {
      emptyCell.colSpan = Math.max(1, next.columns.length);
      setText(emptyCell, next.emptyText);
      body.append(emptyRow);
    }
    for (const node of styled) {
      if (table.contains(node)) continue;
      clearHandlers(node);
      styled.delete(node);
    }
    if (!wrapper.parentNode) host.append(wrapper);
    if (active && table.contains(active) && !active.matches(':focus'))
      active.focus({ preventScroll: true });

    // A sort can move a cell ref to another row. Release old refs first.
    for (const node of stale) {
      if (revision !== version) return;
      const previous = bindings.get(node);
      bindings.delete(node);
      previous?.release();
    }
    for (const attach of pending) {
      if (revision !== version) return;
      attach();
    }
  }

  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      revision++;
      for (const { release } of bindings.values()) release();
      bindings.clear();
      for (const node of styled) clearHandlers(node);
      styled.clear();
      rows.length = 0;
      for (const record of headings.values()) record.destroy();
      headings.clear();
      wrapper.remove();
    }
  };
}
