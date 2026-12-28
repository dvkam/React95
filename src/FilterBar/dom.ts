import {
  createControlElements,
  keyedRows,
  setText
} from '../common/controlElements';
import {
  attribute,
  createRefBinding,
  setStyle,
  type ElementRef,
  type NativeStyle
} from '../common/elementProps';
import { generatedId } from '../common/generatedId';
import { openEditor } from './editor';
import {
  filterSummary,
  focusAfterRemoval,
  rememberFocus,
  removalLabel,
  type FilterBarItem,
  type FilterBarOptions as FilterOptions
} from './model';
export type { FilterBarItem, FilterBarAddConfig } from './model';

export type FilterBarOptions = Omit<FilterOptions, 'addTriggerSlot'> & {
  addTriggerSlot?: ChildNode | string | number | null;
  style?: NativeStyle;
  ref?: ElementRef<HTMLDivElement>;
};

export function mountFilterBar(
  element: HTMLElement,
  options: FilterBarOptions
) {
  const { el, button } = createControlElements(element.ownerDocument);
  const root = el('div');
  const bind = createRefBinding<HTMLDivElement>();
  const title = el('strong', '', 'Filters');
  title.tabIndex = -1;
  const list = el('ul');
  attribute(list, 'aria-label', 'Filters');
  const add = el('div', 'kit95-filter-bar__add');
  const trigger = button('');
  const heading = el('bdi', '', 'Add filter…');
  heading.dir = 'ltr';
  trigger.append(heading);
  const panel = el('div', 'kit95-filter-bar__panel');
  panel.role = 'group';
  attribute(panel, 'aria-label', 'Add filter');
  panel.id = generatedId('filter-editor');
  panel.hidden = true;
  attribute(trigger, 'aria-controls', panel.id);
  attribute(trigger, 'aria-expanded', 'false');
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
  status.ariaAtomic = 'true';
  root.append(title, list, add, meta, status);

  let current = options;
  let editor: ReturnType<typeof openEditor> | undefined;
  let destroyed = false;
  const mounted = () => !destroyed;
  function close() {
    editor?.destroy();
    editor = undefined;
    panel.hidden = true;
    attribute(trigger, 'aria-expanded', 'false');
    if (current.addFilterConfig) trigger.focus();
  }
  trigger.onclick = () => {
    if (editor) {
      close();
      return;
    }
    if (!current.addFilterConfig) return;
    attribute(trigger, 'aria-expanded', 'true');
    panel.hidden = false;
    editor = openEditor(panel, close);
    editor.update(current.addFilterConfig);
    editor.focus();
  };
  clear.onclick = () => {
    focusAfterRemoval(list);
    if (mounted()) current.onClear();
  };

  function createRow(id: string) {
    const row = el('li');
    const remove = button('');
    const label = el('bdi');
    const cross = el('span', '', '×');
    cross.ariaHidden = 'true';
    remove.append(label, cross);
    row.append(remove);
    remove.onclick = () => {
      focusAfterRemoval(list, Array.from(list.children).indexOf(row));
      if (mounted()) current.onRemove(id);
    };
    return {
      row,
      update(item: FilterBarItem) {
        setText(label, item.label);
        attribute(remove, 'aria-label', removalLabel(item));
      },
      destroy() {
        remove.onclick = null;
      }
    };
  }
  const rows = keyedRows<FilterBarItem>(list, item => item.id, createRow);

  function update(next: FilterBarOptions) {
    if (!mounted()) return;
    const active = root.querySelector<HTMLElement>(':focus');
    const restore = active && rememberFocus(list, active);
    current = next;
    const { filters, busy, addFilterConfig, addTriggerSlot } = next;
    const summary = filterSummary(next);
    root.className = summary.className;
    setStyle(root, next.style);
    attribute(root, 'dir', next.dir);

    if (addFilterConfig) {
      if (!add.contains(trigger)) add.replaceChildren(trigger, panel);
      editor?.update(addFilterConfig);
    } else {
      if (editor) close();
      if (addTriggerSlot !== add.firstChild) {
        const slot =
          typeof addTriggerSlot === 'number'
            ? String(addTriggerSlot)
            : addTriggerSlot;
        add.replaceChildren(...(slot == null ? [] : [slot]));
      }
    }

    rows(filters);
    if (active && list.contains(active) && !active.matches(':focus'))
      active.focus();
    if (filters.length && !meta.contains(clear)) meta.prepend(clear);
    if (!filters.length) clear.remove();
    if (busy && !count.contains(updating)) count.prepend(updating);
    if (!busy) updating.remove();
    attribute(count, 'aria-busy', Boolean(busy));
    setText(total, summary.count);
    setText(status, summary.announcement);
    restore?.();
    if (mounted()) bind(current.ref, root);
  }

  element.append(root);
  update(options);
  return {
    update,
    destroy() {
      destroyed = true;
      editor?.destroy();
      trigger.onclick = clear.onclick = null;
      rows([]);
      bind();
      root.remove();
    }
  };
}
