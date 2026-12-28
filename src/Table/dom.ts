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

type Cell = Part<HTMLTableCellElement> & {
  colSpan?: number;
  rowSpan?: number;
  headers?: string;
  scope?: 'col' | 'colgroup' | 'row' | 'rowgroup';
};

export type TableColumn = Cell & {
  key: string;
  label: Content | readonly Content[];
  sortable?: boolean;
  disabled?: boolean;
  onSort?: SortHandler;
};

export type TableCellOptions = Cell & {
  children?: Content | readonly Content[];
};

type Value = Content | TableCellOptions | null;
export type TableRowData = Readonly<Record<string, Value>>;

type BaseTable = Part<HTMLTableElement> & {
  caption?: Content | readonly Content[];
  captionProps?: Part<HTMLTableCaptionElement>;
  sort?: TableSort<string> | null;
  onSort?: SortHandler;
};

export type TableOptions = BaseTable & {
  columns: readonly TableColumn[];
  rows: readonly TableRowData[];
  headProps?: Part<HTMLTableSectionElement>;
  bodyProps?: Part<HTMLTableSectionElement>;
  headerRowProps?: Part<HTMLTableRowElement>;
  rowProps?: (data: TableRowData, index: number) => Part<HTMLTableRowElement>;
  emptyText?: string;
};

export type TableSection<T = Value> = Part<HTMLTableSectionElement> & {
  rows: readonly (Part<HTMLTableRowElement> & { cells: readonly T[] })[];
};

/** Supply cells in document order. Omit positions covered by earlier spans. */
export type TableSectionsOptions = BaseTable & {
  columnGroups?: readonly (Part<HTMLTableColElement> & { span?: number })[];
  head?: TableSection<TableColumn>;
  bodies: readonly TableSection[];
  foot?: TableSection;
};

type Row = {
  row: HTMLTableRowElement;
  cells: HTMLTableCellElement[];
  values: (string | number | null | undefined)[];
};
type Section = { node: HTMLTableSectionElement; rows: Row[] };

function cellAttributes(cell: HTMLTableCellElement, props?: Cell) {
  attribute(cell, 'colspan', props?.colSpan);
  attribute(cell, 'rowspan', props?.rowSpan);
  attribute(cell, 'headers', props?.headers);
}

export function mountTable(
  host: HTMLElement,
  options: TableOptions | TableSectionsOptions
) {
  const { el } = createControlElements(host.ownerDocument);
  const wrapper = el('div', 'kit95-table-frame');
  const table = el('table');
  const caption = el('caption');
  const head = el('thead', 'kit95-table-head');
  const groups: HTMLTableColElement[] = [];
  const headers: HTMLTableRowElement[] = [];
  const bodies: Section[] = [];
  let footer: Section | undefined;
  const emptyRow = el('tr', 'kit95-table-row');
  const emptyCell = el('td', 'kit95-table-cell');
  emptyRow.append(emptyCell);
  wrapper.append(table);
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
  const renderedRows = new WeakMap<HTMLElement, Row>();

  // A caller can use a rendered Text node as content in another cell or
  // heading. Leave its source intact even if it already passed the cache check.
  function content(node: HTMLElement, value: TableCellOptions['children']) {
    if (typeof value === 'object') {
      for (const item of asChildren(value)) {
        if (typeof item !== 'object' || item.nodeType !== 3) continue;
        const source = item.parentElement;
        if (!source?.parentElement || source === node) continue;
        const row = renderedRows.get(source.parentElement);
        if (!row) continue;
        const cached = row.values[row.cells.findIndex(cell => cell === source)];
        if (cached !== undefined) source.replaceChildren(String(cached ?? ''));
      }
    }
    setChildren(node, value);
  }

  const styled = new Set<HTMLElement>();
  const bindings = new Map<
    HTMLElement,
    { ref: unknown; release: () => void }
  >();

  function update(next: TableOptions | TableSectionsOptions) {
    if (destroyed) return;
    const sections = 'columns' in next ? undefined : next;
    const headerRows: TableSection<TableColumn>['rows'] =
      'columns' in next ? [{ cells: next.columns }] : (next.head?.rows ?? []);
    const keys = new Set<string>();
    for (const { cells } of headerRows) {
      for (const { key } of cells) {
        if (keys.has(key))
          throw new Error('Table requires unique column keys.');
        keys.add(key);
      }
    }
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

    const children: HTMLElement[] = [];
    part(table, 'kit95-table', next);
    part(
      caption,
      'kit95-table-caption',
      next.caption === undefined ? undefined : next.captionProps
    );
    content(caption, next.caption);
    if (next.caption !== undefined) children.push(caption);

    groups.length = sections?.columnGroups?.length ?? 0;
    sections?.columnGroups?.forEach((group, i) => {
      const col = (groups[i] ??= el('colgroup'));
      part(col, 'kit95-table-column-group', group);
      attribute(col, 'span', group.span);
      children.push(col);
    });

    part(
      head,
      'kit95-table-head',
      'columns' in next ? next.headProps : next.head
    );
    if ('columns' in next || next.head) children.push(head);
    for (const [key, record] of headings) {
      if (keys.has(key)) continue;
      record.destroy();
      headings.delete(key);
    }
    function heading(column: TableColumn) {
      const record = headings.get(column.key) ?? createHeading();
      headings.set(column.key, record);
      const { cell, button, plain, arrow } = record;
      const { onClick: _click, onTouchStart: _touch, ...passive } = column;
      part(cell, 'kit95-table-heading', column.disabled ? passive : column);
      cellAttributes(cell, column);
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
        content(button, [...asChildren(column.label), arrow]);
        if (cell.firstChild !== button) cell.replaceChildren(button);
      } else {
        button.onclick = null;
        content(plain, column.label);
        if (cell.firstChild !== plain) cell.replaceChildren(plain);
      }
      return cell;
    }
    headers.length = headerRows.length;
    headerRows.forEach((row, i) => {
      const header = (headers[i] ??= el('tr'));
      part(
        header,
        'kit95-table-row',
        'columns' in next ? next.headerRowProps : row
      );
      setChildren(header, row.cells.map(heading));
    });
    setChildren(head, headers);

    function renderCell(record: Row, index: number, value: Value = null) {
      const { row, cells, values } = record;
      // Rows can change in place. Skip only equal primitive values.
      if (values[index] === value) return;
      let cell = cells[index];
      const rich =
        value !== null && typeof value === 'object' && !('nodeType' in value);
      const scope = rich ? value.scope : undefined;
      const tag = scope ? 'th' : 'td';
      const base = scope ? 'kit95-table-heading' : 'kit95-table-cell';
      if (!cell || cell.localName !== tag) {
        const replacement = el(tag, base);
        if (cell) cell.replaceWith(replacement);
        else row.append(replacement);
        cells[index] = cell = replacement;
      }
      values[index] =
        value !== null && typeof value === 'object' ? undefined : value;
      if (rich) {
        part(cell, base, value);
        cellAttributes(cell, value);
        attribute(cell, 'scope', scope);
        content(cell, value.children);
        return cell;
      }
      if (styled.has(cell)) {
        cellAttributes(cell);
        part(cell, base);
      }
      if (value && typeof value === 'object') content(cell, value);
      else {
        // Do not mutate a Text node the caller may reuse later.
        cell.textContent = value === null ? '' : String(value);
      }
      return;
    }

    function renderRows<T>(
      { node, rows }: Section,
      entries: readonly T[],
      render: (record: Row, entry: T, index: number) => number
    ) {
      children.push(node);
      while (rows.length > entries.length) rows.pop()?.row.remove();
      entries.forEach((entry, i) => {
        const record = rows[i] ?? {
          row: el('tr', 'kit95-table-row'),
          cells: [],
          values: []
        };
        const length = render(record, entry, i);
        if (record.cells.length > length) {
          record.values.length = length;
          while (record.cells.length > length) record.cells.pop()?.remove();
        }
        if (!rows[i]) {
          renderedRows.set(record.row, record);
          rows.push(record);
          node.append(record.row);
        }
      });
    }

    function renderSection(
      section: Section,
      options: TableSection,
      base: string
    ) {
      part(section.node, base, options);
      renderRows(section, options.rows, (record, row) => {
        part(record.row, 'kit95-table-row', row);
        row.cells.forEach((value, j) => renderCell(record, j, value));
        return row.cells.length;
      });
    }

    emptyRow.remove();
    bodies.length = sections?.bodies.length ?? 1;
    function body(index: number) {
      return (bodies[index] ??= {
        node: el('tbody', 'kit95-table-body'),
        rows: []
      });
    }
    if ('columns' in next) {
      const section = body(0);
      part(section.node, 'kit95-table-body', next.bodyProps);
      // Each entry is the first row that can use this column after a span.
      const available = Array.from({ length: next.columns.length }, () => 0);
      renderRows(section, next.rows, (record, data, index) => {
        if (next.rowProps || styled.has(record.row))
          part(record.row, 'kit95-table-row', next.rowProps?.(data, index));
        let count = 0;
        next.columns.forEach(({ key }, i) => {
          if ((available[i] ?? 0) > index) return;
          const value = Object.hasOwn(data, key) ? (data[key] ?? null) : null;
          const cell = renderCell(record, count++, value);
          if (cell)
            available.fill(
              index + (cell.rowSpan || next.rows.length),
              i,
              i + cell.colSpan
            );
        });
        return count;
      });
      if (!next.rows.length && next.emptyText !== undefined) {
        emptyCell.colSpan = Math.max(1, next.columns.length);
        setText(emptyCell, next.emptyText);
        section.node.append(emptyRow);
      }
    } else {
      next.bodies.forEach((options, i) =>
        renderSection(body(i), options, 'kit95-table-body')
      );
    }
    if (sections?.foot) {
      footer ??= { node: el('tfoot'), rows: [] };
      renderSection(footer, sections.foot, 'kit95-table-foot');
    } else footer = undefined;
    setChildren(table, children);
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
      groups.length = headers.length = bodies.length = 0;
      footer = undefined;
      for (const record of headings.values()) record.destroy();
      headings.clear();
      wrapper.remove();
    }
  };
}
