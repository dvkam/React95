import {
  attrs,
  classes,
  common,
  escape,
  type Common,
  type Text
} from '../fields/html';
import { getTableSortAttributes, nextTableSort, type TableSort } from './core';
import type { TableCellLayout, TableHeadingLayout } from './layout';

type Content = Text | readonly Text[];
type Cell = Common & TableCellLayout;
type Value = Text | ServerTableCellOptions | null;

export type ServerTableColumn = Common & TableHeadingLayout<Content>;

export type ServerTableCellOptions = Cell & { children?: Content };
export type ServerTableRowData = Readonly<Record<string, Value>>;
export type ServerTableSection<T = Value> = Common & {
  rows: readonly (Common & { cells: readonly T[] })[];
};

type Table = Common & {
  caption?: Content;
  captionProps?: Common;
  sort?: TableSort<string> | null;
  /** Return the submit button's fields, or omit the button for this heading. */
  sortButton?: (
    next: TableSort<string>
  ) => { name: string; value: Text; form?: string } | undefined;
};

export type ServerTableOptions = Table & {
  columns: readonly ServerTableColumn[];
  rows: readonly ServerTableRowData[];
  headProps?: Common;
  bodyProps?: Common;
  headerRowProps?: Common;
  rowProps?: (data: ServerTableRowData, index: number) => Common;
  emptyText?: string;
};

export type ServerTableSectionsOptions = Table & {
  columnGroups?: readonly (Common & { span?: number })[];
  head?: ServerTableSection<ServerTableColumn>;
  bodies: readonly ServerTableSection[];
  foot?: ServerTableSection;
};

function text(content?: Content) {
  return escape(
    typeof content === 'object' ? content.join('') : (content ?? '')
  );
}

function part(base: string, props: Common = {}) {
  return { ...common(props), class: classes(base, props.className) };
}

// HTML limits a column span to 1000 and a row span to 65534.
// A zero row span covers the rest of the current row group.
function span(value: number | undefined, row = false) {
  if (value === undefined) return;
  if (!Number.isFinite(value) || value < 0) return 1;
  return Math.min(row ? 65534 : 1000, Math.max(row ? 0 : 1, Math.trunc(value)));
}

function cellAttributes(props: Cell, scope = props.scope) {
  return {
    ...part(scope ? 'kit95-table-heading' : 'kit95-table-cell', props),
    scope,
    headers: props.headers,
    colspan: span(props.colSpan),
    rowspan: span(props.rowSpan, true)
  };
}

function cell(value: Value = null): string {
  if (value === null || typeof value !== 'object')
    return '<td class="kit95-table-cell">' + escape(value ?? '') + '</td>';
  const tag = value.scope ? 'th' : 'td';
  const attributes = attrs(cellAttributes(value));
  return `<${tag}${attributes}>${text(value.children)}</${tag}>`;
}

function row(props: Common | undefined, body: string) {
  return `<tr${attrs(part('kit95-table-row', props))}>${body}</tr>`;
}

function section(tag: 'tbody' | 'tfoot', props: ServerTableSection) {
  const name = tag === 'tbody' ? 'kit95-table-body' : 'kit95-table-foot';
  const content = props.rows
    .map(item => row(item, item.cells.map(cell).join('')))
    .join('');
  return `<${tag}${attrs(part(name, props))}>${content}</${tag}>`;
}

function body(options: ServerTableOptions) {
  const { columns, rows, emptyText } = options;
  const available = Array.from({ length: columns.length }, () => 0);
  let html = `<tbody${attrs(part('kit95-table-body', options.bodyProps))}>`;
  rows.forEach((data, index) => {
    let cells = '';
    columns.forEach(({ key }, i) => {
      if ((available[i] ?? 0) > index) return;
      const value = Object.hasOwn(data, key) ? data[key] : null;
      if (value && typeof value === 'object') {
        available.fill(
          index + ((span(value.rowSpan, true) ?? 1) || rows.length),
          i,
          i + (span(value.colSpan) ?? 1)
        );
      }
      cells += cell(value);
    });
    html += row(options.rowProps?.(data, index), cells);
  });
  if (!rows.length && emptyText !== undefined)
    html += row(
      undefined,
      cell({ colSpan: Math.max(1, columns.length), children: emptyText })
    );
  return html + '</tbody>';
}

export function renderTable(
  options: ServerTableOptions | ServerTableSectionsOptions
) {
  const keys = new Set<string>();
  function heading(column: ServerTableColumn) {
    if (keys.has(column.key))
      throw new Error('Table requires unique column keys.');
    keys.add(column.key);
    const direction =
      column.key === options.sort?.column ? options.sort.direction : null;
    const attributes = attrs({
      ...cellAttributes(column, column.scope ?? 'col'),
      ...getTableSortAttributes(direction),
      'aria-disabled': String(Boolean(column.disabled))
    });
    const label = text(column.label);
    const submit =
      column.sortable === false
        ? undefined
        : options.sortButton?.(nextTableSort(column.key, options.sort));
    let content = `<div>${label}</div>`;
    if (submit) {
      if (!submit.name)
        throw new TypeError('A table sort button needs a name.');
      const button = attrs({
        class: 'kit95-table-sort',
        type: 'submit',
        name: submit.name,
        value: submit.value,
        form: submit.form,
        disabled: column.disabled
      });
      const arrow =
        direction === 'asc' ? '▲' : direction === 'desc' ? '▼' : '↕';
      content = `<button${button}>${label}<span aria-hidden="true">${arrow}</span></button>`;
    }
    return `<th${attributes}>${content}</th>`;
  }
  const table = attrs(part('kit95-table', options));
  let html = `<div class="kit95-table-frame"><table${table}>`;
  if (options.caption !== undefined) {
    const attributes = attrs(part('kit95-table-caption', options.captionProps));
    html += `<caption${attributes}>${text(options.caption)}</caption>`;
  }
  if ('columns' in options) {
    const attributes = attrs(part('kit95-table-head', options.headProps));
    const header = row(
      options.headerRowProps,
      options.columns.map(heading).join('')
    );
    html += `<thead${attributes}>${header}</thead>`;
    html += body(options);
  } else {
    for (const group of options.columnGroups ?? []) {
      const attributes = attrs({
        ...part('kit95-table-column-group', group),
        span: span(group.span)
      });
      html += `<colgroup${attributes}></colgroup>`;
    }
    if (options.head) {
      html += `<thead${attrs(part('kit95-table-head', options.head))}>`;
      for (const item of options.head.rows)
        html += row(item, item.cells.map(heading).join(''));
      html += '</thead>';
    }
    for (const group of options.bodies) html += section('tbody', group);
    if (options.foot) html += section('tfoot', options.foot);
  }
  return html + '</table></div>';
}
