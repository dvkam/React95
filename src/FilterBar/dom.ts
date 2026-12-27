import { createControlElements, setText } from '../common/controlElements';
import { openEditor } from './editor';
import {
  filterSummary,
  focusAfterRemoval,
  rememberFocus,
  removalLabel,
  type FilterBarOptions
} from './model';
export type {
  FilterBarOptions,
  FilterBarItem,
  FilterBarAddConfig
} from './model';

let panelId = 0;

export function mountFilterBar(
  element: HTMLElement,
  options: FilterBarOptions
) {
  const { el, button } = createControlElements(element.ownerDocument);
  const root = el('div');
  const title = el('strong', '', 'Filters');
  title.tabIndex = -1;
  const list = el('ul');
  list.setAttribute('aria-label', 'Filters');
  const add = el('div', 'kit95-filter-bar__add');
  const trigger = button('');
  const heading = el('bdi', '', 'Add filter…');
  heading.dir = 'ltr';
  trigger.append(heading);
  const panel = el('div', 'kit95-filter-bar__panel');
  panel.role = 'group';
  panel.setAttribute('aria-label', 'Add filter');
  panel.id = 'kit95-filter-editor-' + ++panelId;
  panel.hidden = true;
  trigger.setAttribute('aria-controls', panel.id);
  trigger.setAttribute('aria-expanded', 'false');
  const meta = el('div', 'kit95-filter-bar__meta');
  const clear = button('Clear all');
  const count = el('div');
  const updating = el('bdi', '', 'Updating… · ');
  const total = el('bdi');
  updating.dir = total.dir = 'ltr';
  count.append(total);
  meta.append(count);
  const status = el('div');
  status.role = 'status';
  status.setAttribute('aria-atomic', 'true');
  root.append(title, list, add, meta, status);

  let current = options;
  let editor: ReturnType<typeof openEditor> | undefined;
  let destroyed = false;
  function close() {
    editor?.destroy();
    editor = undefined;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }
  trigger.onclick = () => {
    if (editor) {
      close();
      return;
    }
    if (!current.addFilterConfig) return;
    trigger.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    editor = openEditor(panel, close);
    editor.update(current.addFilterConfig);
    editor.focus();
  };
  clear.onclick = () => {
    focusAfterRemoval(list);
    current.onClear();
  };

  function createRow(id: string) {
    const row = el('li');
    const remove = button('');
    const label = el('bdi');
    const cross = el('span', '', '×');
    cross.setAttribute('aria-hidden', 'true');
    remove.append(label, cross);
    row.append(remove);
    remove.onclick = () => {
      focusAfterRemoval(list, Array.from(list.children).indexOf(row));
      current.onRemove(id);
    };
    return { row, remove, label };
  }
  const rows = new Map<string, ReturnType<typeof createRow>>();

  function update(next: FilterBarOptions) {
    if (destroyed) return;
    const active = root.ownerDocument.activeElement;
    const restore =
      active && root.contains(active) ? rememberFocus(list, active) : undefined;
    current = next;
    const { filters, busy, addFilterConfig, addTriggerSlot } = next;
    const summary = filterSummary(next);
    root.className = summary.className;
    if (next.dir) root.dir = next.dir;
    else root.removeAttribute('dir');

    if (addFilterConfig) {
      if (!add.contains(trigger)) add.replaceChildren(trigger, panel);
      editor?.update(addFilterConfig);
    } else {
      if (editor) close();
      if (addTriggerSlot !== add.firstElementChild) {
        add.replaceChildren(...(addTriggerSlot ? [addTriggerSlot] : []));
      }
    }

    const ids = new Set(filters.map(item => item.id));
    for (const [id, { row, remove }] of rows) {
      if (ids.has(id)) continue;
      remove.onclick = null;
      row.remove();
      rows.delete(id);
    }
    filters.forEach((item, index) => {
      const record = rows.get(item.id) ?? createRow(item.id);
      rows.set(item.id, record);
      const { row, remove, label } = record;
      setText(label, item.label);
      remove.setAttribute('aria-label', removalLabel(item));
      const position = list.children.item(index);
      if (position !== row) {
        list.insertBefore(row, position);
        if (active === remove) remove.focus();
      }
    });
    if (filters.length && !meta.contains(clear)) meta.prepend(clear);
    if (!filters.length) clear.remove();
    if (busy && !count.contains(updating)) count.prepend(updating);
    if (!busy) updating.remove();
    count.setAttribute('aria-busy', String(Boolean(busy)));
    setText(total, summary.count);
    setText(status, summary.announcement);
    restore?.();
  }

  update(options);
  element.append(root);
  return {
    update,
    destroy() {
      destroyed = true;
      editor?.destroy();
      trigger.onclick = clear.onclick = null;
      for (const { remove } of rows.values()) remove.onclick = null;
      rows.clear();
      root.remove();
    }
  };
}
