import { createControlElements, setText } from '../common/controlElements';
import { mergeClassName } from '../common/layout';
import {
  attribute,
  updateField,
  type PickerFieldOptions
} from '../common/pickerFields';
import { getSize } from '../common/utils';
import {
  getSelectKeyAction,
  getSelectState,
  moveSelectIndex,
  searchSelectOptions,
  type SelectOption
} from './core';

type Value = string | number;
type Option = SelectOption<Value>;

export type SelectOptions = PickerFieldOptions & {
  options: readonly Option[];
  value?: Value;
  defaultValue?: Value;
  readOnly?: boolean;
  shadow?: boolean;
  width?: number | string;
  menuMaxHeight?: number | string;
  formatDisplay?: (option: Option) => string;
  onChange?: (option: Option, event: Event) => void;
  onOpen?: (event: Event) => void;
  onClose?: (event: Event) => void;
};

let nextId = 0;

export function mountSelect(host: HTMLElement, options: SelectOptions) {
  const doc = host.ownerDocument;
  const { el } = createControlElements(doc);
  const root = el('div');
  // A text field with hidden and readonly has independent live and reset
  // values. FormData can read it immediately after form.reset().
  const input = el('input');
  input.hidden = input.readOnly = true;
  const trigger = el('div', 'kit95-select__trigger');
  trigger.role = 'button';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const content = el('div', 'kit95-select__content');
  const arrow = el('div', 'kit95-select__button');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.append(el('span', 'kit95-select__icon'));
  trigger.append(content, arrow);
  root.append(input, trigger);
  host.append(root);
  const menu = el('div', 'kit95-select__menu');
  menu.role = 'listbox';
  menu.id = 'kit95-select-' + ++nextId;
  menu.tabIndex = -1;
  let current = options;
  const initial = () =>
    current.value ?? current.defaultValue ?? current.options[0]?.value;
  let value = initial();
  let active: Option | undefined;
  let prefix = '';
  let lastKey = 0;
  let destroyed = false;
  const enabled = () => !current.readOnly && !input.matches(':disabled');
  const open = () => menu.parentNode === root;

  function display() {
    const { selectedOption } = getSelectState(current.options, value);
    const label = selectedOption
      ? (current.formatDisplay?.(selectedOption) ??
        selectedOption.label ??
        String(selectedOption.value))
      : '';
    setText(content, label);
    input.value = String(value ?? '');
    attribute(input, 'name', value === undefined ? undefined : current.name);
    attribute(
      menu,
      'aria-label',
      current.ariaLabel ?? (current.ariaLabelledBy ? undefined : label)
    );
  }

  const rows: HTMLDivElement[] = [];
  let highlighted: HTMLDivElement | undefined;
  function activate(index: number, focus = true) {
    active = current.options[index];
    const previous = highlighted;
    if (previous) {
      previous.tabIndex = -1;
      previous.removeAttribute('data-active');
    }
    const node = rows[index];
    highlighted = node;
    if (node) {
      node.tabIndex = 0;
      node.setAttribute('data-active', '');
    }
    if (focus) (node ?? menu).focus();
  }

  function renderMenu(focus: boolean) {
    const state = getSelectState(current.options, value, active);
    current.options.forEach((option, index) => {
      let row = rows[index];
      if (!row) {
        row = el('div', 'kit95-select__option');
        row.role = 'option';
        row.tabIndex = -1;
        row.dataset['index'] = String(index);
        rows.push(row);
        menu.append(row);
      }
      setText(row, option.label ?? String(option.value));
      row.dataset['value'] = String(option.value);
      row.setAttribute('aria-selected', String(index === state.selectedIndex));
    });
    activate(state.activeIndex, focus);
    for (const row of rows.splice(current.options.length)) row.remove();
  }

  function outside(event: MouseEvent) {
    if (!event.composedPath().includes(root)) close(event, false);
  }
  function show(event: Event) {
    active = undefined;
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-controls', menu.id);
    root.append(menu);
    doc.addEventListener('mousedown', outside);
    renderMenu(true);
    current.onOpen?.(event);
  }
  function close(event?: Event, focus = false) {
    const wasOpen = open();
    active = undefined;
    prefix = '';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
    doc.removeEventListener('mousedown', outside);
    if (focus) trigger.focus();
    menu.remove();
    if (event && wasOpen) current.onClose?.(event);
  }
  function select(index: number, event: Event) {
    const option = current.options[index];
    if (!option || value === option.value) return;
    if (current.value === undefined) {
      value = option.value;
      display();
    }
    current.onChange?.(option, event);
  }

  let pending: Event | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function flush() {
    if (pending?.eventPhase !== Event.NONE) return;
    const event = pending;
    pending = undefined;
    if (event.defaultPrevented || destroyed) return;
    value = initial();
    display();
    close(undefined, menu.contains(doc.activeElement));
  }
  function reset(event: Event) {
    if (input.form !== event.target) return;
    flush();
    pending = event;
    clearTimeout(timer);
    timer = setTimeout(flush, 0);
  }
  const tree = input.getRootNode();
  tree.addEventListener('reset', reset, true);

  function toggle(event: MouseEvent) {
    if (event.button !== 0 || !enabled()) return;
    event.preventDefault();
    flush();
    if (open()) close(event, true);
    else show(event);
  }
  trigger.onmousedown = toggle;
  trigger.onclick = event => {
    if (!event.detail) toggle(event);
  };
  menu.onmouseover = event => {
    if (!enabled()) return;
    const index = Number((event.target as HTMLElement).dataset['index']);
    if (index >= 0) activate(index, false);
  };
  menu.onclick = event => {
    if (!enabled()) return;
    flush();
    const index = Number((event.target as HTMLElement).dataset['index']);
    if (!rows[index] || !open()) return;
    select(index, event);
    if (!destroyed) close(event, true);
  };
  function blur(event: FocusEvent) {
    if (event.relatedTarget && !root.contains(event.relatedTarget as Node))
      close(event);
  }
  root.addEventListener('focusout', blur);
  root.onkeydown = event => {
    if (event.defaultPrevented || !enabled()) return;
    flush();
    const action = getSelectKeyAction(event, open());
    if (!action) {
      if (
        !open() &&
        event.key === 'Enter' &&
        !event.isComposing &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault();
        show(event);
      }
      return;
    }
    if (action.type !== 'commit' || action.focusTrigger) event.preventDefault();
    const { activeIndex, selectedIndex } = getSelectState(
      current.options,
      value,
      active
    );
    switch (action.type) {
      case 'open':
        show(event);
        break;
      case 'move':
        activate(
          moveSelectIndex(
            action.move,
            current.options.length,
            activeIndex,
            selectedIndex
          )
        );
        break;
      case 'dismiss':
        close(event, true);
        break;
      case 'commit':
        select(activeIndex, event);
        if (!destroyed) close(event, action.focusTrigger);
        break;
      case 'search': {
        event.stopPropagation();
        const match = searchSelectOptions(
          current.options,
          event.timeStamp - lastKey < 1000 ? prefix : '',
          action.letter,
          open() ? activeIndex : selectedIndex
        );
        prefix = match.prefix;
        lastKey = event.timeStamp;
        if (match.index >= 0) {
          if (open()) activate(match.index);
          else select(match.index, event);
        }
      }
    }
  };

  function syncDisabled() {
    root.toggleAttribute('data-disabled', input.matches(':disabled'));
    trigger.tabIndex = enabled() ? 0 : -1;
    trigger.setAttribute('aria-disabled', String(!enabled()));
    if (!enabled()) close();
  }
  const observer = new MutationObserver(syncDisabled);
  for (
    let group = root.closest('fieldset');
    group;
    group = group.parentElement?.closest('fieldset') ?? null
  ) {
    observer.observe(group, { attributeFilter: ['disabled'] });
  }
  function update(next: SelectOptions) {
    if (destroyed) return;
    flush();
    current = next;
    value = next.value ?? value ?? initial();
    root.className = mergeClassName('kit95-select', next.className);
    updateField(root, input, next, trigger);
    input.defaultValue = String(initial() ?? '');
    attribute(root, 'data-shadow', next.shadow === false ? 'false' : undefined);
    arrow.dataset['variant'] = next.variant === 'flat' ? 'flat' : 'raised';
    root.style.width = getSize(next.width ?? '');
    menu.style.maxHeight = getSize(next.menuMaxHeight ?? '');
    menu.style.overflow = next.menuMaxHeight === undefined ? '' : 'auto';
    attribute(menu, 'aria-labelledby', next.ariaLabelledBy);
    syncDisabled();
    display();
    if (open()) renderMenu(menu.contains(doc.activeElement));
  }

  update(options);
  return {
    update,
    destroy() {
      destroyed = true;
      observer.disconnect();
      tree.removeEventListener('reset', reset, true);
      clearTimeout(timer);
      root.removeEventListener('focusout', blur);
      trigger.onmousedown =
        trigger.onclick =
        menu.onclick =
        menu.onmouseover =
        root.onkeydown =
          null;
      close();
      root.remove();
    }
  };
}
