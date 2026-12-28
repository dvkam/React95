import { createControlElements, setText } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import {
  attribute,
  clearHandlers,
  frame,
  nativeAttributes,
  type NativeOptions
} from '../common/native';
import { observeReset } from '../common/observeReset';
import { getSize } from '../common/utils';
import {
  getSelectKeyAction,
  getSelectState,
  moveSelectIndex,
  searchSelectOptions,
  type SelectOption
} from './core';
import { createSelectFrame, type SelectFieldOptions } from './domShared';
import { revealOption, selectOptions } from './options';

export { mountSelectNative, type SelectNativeOptions } from './domNative';
export type { SelectNativeGroup, SelectNativeOption } from './nativeOptions';
export type { SelectOption } from './core';

type Value = string | number;
type Option = SelectOption<Value>;

export type SelectRef = {
  readonly node: HTMLInputElement;
  readonly value: string;
  focus: (options?: FocusOptions) => void;
};

export type SelectOptions = SelectFieldOptions<Value> & {
  options?: readonly (Option | null | undefined)[];
  as?: keyof HTMLElementTagNameMap;
  ref?: ElementRef<SelectRef>;
  inputProps?: NativeOptions;
  labelId?: string;
  open?: boolean;
  menuMaxHeight?: number | string;
  formatDisplay?: (option: Option) => string;
  onMouseDown?: (event: MouseEvent) => void;
  onOpen?: (event: Event) => void;
  onClose?: (event: Event) => void;
};

let nextId = 0;

export function mountSelect(host: HTMLElement, options: SelectOptions = {}) {
  const doc = host.ownerDocument;
  const { el } = createControlElements(doc);
  const { root, arrow, render } = createSelectFrame(host, false);
  const bind = createRefBinding<SelectRef>();
  // A text field with hidden and readonly has independent live and reset
  // values. FormData can read it immediately after form.reset().
  const input = el('input');
  input.hidden = input.readOnly = true;
  let trigger = el(options.as ?? 'div');
  const content = el('div', 'kit95-select__content');
  trigger.append(content, arrow);
  root.append(input, trigger);
  host.append(root);
  const menu = el('div', 'kit95-select__menu');
  menu.role = 'listbox';
  menu.id = 'kit95-select-' + ++nextId;
  menu.tabIndex = -1;
  let current = options;
  let choices: Option[] = [];
  const initial = () =>
    current.value ?? current.defaultValue ?? choices[0]?.value;
  let value: Value | undefined;
  let active: Option | undefined;
  let prefix = '';
  let lastKey = 0;
  let destroyed = false;
  let revision = 0;
  const enabled = () => !current.readOnly && !input.matches(':disabled');
  const combobox = () => current.role === 'combobox';
  const open = () => menu.parentNode === root;

  const handle: SelectRef = {
    node: input,
    get value() {
      return input.value;
    },
    focus: options => trigger.focus(options)
  };

  function display() {
    const { selectedOption } = getSelectState(choices, value);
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
      trigger.getAttribute('aria-label') ??
        (trigger.hasAttribute('aria-labelledby') ? undefined : label)
    );
  }

  const rows: HTMLDivElement[] = [];
  let highlighted: HTMLDivElement | undefined;
  function activate(index: number, focus = true) {
    active = choices[index];
    const previous = highlighted;
    const node = rows[index];
    if (previous && previous !== node) {
      previous.tabIndex = -1;
      previous.removeAttribute('data-active');
    }
    highlighted = node;
    if (node) {
      attribute(node, 'tabindex', combobox() ? -1 : 0);
      attribute(node, 'data-active', '');
    }
    if (combobox()) {
      attribute(trigger, 'aria-activedescendant', node?.id);
      if (focus && node) revealOption(menu, node);
    } else if (focus) (node ?? menu).focus();
  }

  function renderMenu(focus: boolean) {
    const state = getSelectState(choices, value, active);
    choices.forEach((option, index) => {
      let row = rows[index];
      if (!row) {
        row = el('div', 'kit95-select__option');
        row.role = 'option';
        row.id = menu.id + '-' + index;
        row.tabIndex = -1;
        row.dataset['index'] = String(index);
        rows.push(row);
        menu.append(row);
      }
      setText(row, option.label ?? String(option.value));
      attribute(row, 'data-value', String(option.value));
      attribute(row, 'aria-selected', index === state.selectedIndex);
    });
    activate(state.activeIndex, focus);
    for (const row of rows.splice(choices.length)) row.remove();
  }

  function outside(event: MouseEvent) {
    if (!event.composedPath().includes(root)) close(event, false);
  }
  function reflectOpen() {
    trigger.setAttribute('aria-expanded', String(open()));
    attribute(trigger, 'aria-controls', open() ? menu.id : undefined);
    attribute(
      trigger,
      'aria-owns',
      open() && !combobox() ? menu.id : undefined
    );
    if (!open() && combobox()) trigger.removeAttribute('aria-activedescendant');
  }
  function showMenu(focus: boolean) {
    active = undefined;
    root.append(menu);
    reflectOpen();
    doc.addEventListener('mousedown', outside);
    renderMenu(focus);
  }
  function show(event: Event) {
    if (current.open === undefined) showMenu(true);
    current.onOpen?.(event);
  }
  function close(event?: Event, focus = false) {
    if (!open()) return;
    if (!event || current.open === undefined) {
      active = undefined;
      prefix = '';
      doc.removeEventListener('mousedown', outside);
      menu.remove();
      reflectOpen();
      if (focus) trigger.focus({ preventScroll: true });
    }
    if (!destroyed && event) current.onClose?.(event);
  }
  function select(index: number, event: Event) {
    const option = choices[index];
    if (!option || value === option.value) return;
    if (current.value === undefined) {
      value = option.value;
      display();
      if (current.open && open()) renderMenu(false);
    }
    current.onChange?.(option, event);
  }

  const reset = observeReset(input, () => {
    value = initial();
    active = undefined;
    prefix = '';
    display();
    if (current.open && open()) renderMenu(menu.matches(':focus-within'));
    else close(undefined, menu.matches(':focus-within'));
  });

  function toggle(event: MouseEvent) {
    if (event.button !== 0 || !enabled()) return;
    event.preventDefault();
    reset.flush();
    if (open()) close(event, true);
    else {
      trigger.focus({ preventScroll: true });
      if (!destroyed && enabled() && !open()) show(event);
    }
  }
  menu.onmousedown = event => {
    if (combobox()) event.preventDefault();
  };
  menu.onmouseover = event => {
    if (!enabled()) return;
    const index = Number((event.target as HTMLElement).dataset['index']);
    if (index >= 0) activate(index, false);
  };
  menu.onclick = event => {
    if (!enabled()) return;
    reset.flush();
    const index = Number((event.target as HTMLElement).dataset['index']);
    if (!rows[index] || !open()) return;
    select(index, event);
    if (!destroyed) close(event, true);
  };
  function blur(event: FocusEvent) {
    if (
      current.open === undefined &&
      event.relatedTarget &&
      !root.contains(event.relatedTarget as Node)
    )
      close(event);
  }
  root.addEventListener('focusout', blur);
  root.onkeydown = event => {
    if (event.defaultPrevented || !enabled()) return;
    reset.flush();
    const action = getSelectKeyAction(event, open(), combobox());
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
    if (
      combobox() &&
      !open() &&
      (action.type === 'move' || action.type === 'search')
    ) {
      show(event);
      if (destroyed || !open()) return;
    }
    const { activeIndex, selectedIndex } = getSelectState(
      choices,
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
            choices.length,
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
          choices,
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
    const disabled = input.matches(':disabled');
    root.toggleAttribute('data-disabled', disabled);
    arrow.toggleAttribute('data-disabled', disabled);
    attribute(trigger, 'tabindex', enabled() ? (current.tabIndex ?? 0) : -1);
    trigger.setAttribute('aria-disabled', String(!enabled()));
    if (!enabled() || current.open === false)
      close(undefined, enabled() && menu.matches(':focus-within'));
    else if (current.open && !open()) showMenu(trigger.matches(':focus'));
  }
  const observer = new MutationObserver(syncDisabled);
  for (
    let group = root.closest('fieldset');
    group;
    group = group.parentElement?.closest('fieldset') ?? null
  ) {
    observer.observe(group, { attributeFilter: ['disabled'] });
  }
  function clearTrigger() {
    clearHandlers(trigger);
    trigger.onmousedown = null;
  }

  function updateTrigger(next: SelectOptions) {
    const tag = next.as ?? 'div';
    const replace = trigger.localName !== tag;
    const focused = replace && trigger.matches(':focus');
    if (replace) {
      const previous = trigger;
      clearTrigger();
      trigger = el(tag);
      trigger.append(content, arrow);
      previous.replaceWith(trigger);
    }
    // Even briefly removing tabindex from a div drops keyboard focus.
    nativeAttributes(trigger, { ...next, tabIndex: next.tabIndex ?? 0 });
    trigger.className = 'kit95-select__trigger';
    trigger.role = next.role ?? 'button';
    if (tag === 'button') trigger.setAttribute('type', 'button');
    trigger.setAttribute('aria-haspopup', 'listbox');
    if (!trigger.hasAttribute('aria-labelledby'))
      attribute(trigger, 'aria-labelledby', next.labelId);
    attribute(
      menu,
      'aria-labelledby',
      trigger.getAttribute('aria-labelledby') ?? undefined
    );
    reflectOpen();
    trigger.onmousedown = event => {
      toggle(event);
      if (!destroyed) current.onMouseDown?.(event);
    };
    trigger.onclick = event => {
      current.onClick?.(event);
      if (!destroyed && !event.defaultPrevented && !event.detail) toggle(event);
    };
    trigger.onfocus = event => {
      prefix = '';
      current.onFocus?.(event);
    };
    trigger.onblur = event => {
      if (open() && !combobox()) return;
      prefix = '';
      current.onBlur?.(event);
    };
    syncDisabled();
    if (focused && enabled()) trigger.focus({ preventScroll: true });
  }

  function update(next: SelectOptions) {
    if (destroyed) return;
    const version = ++revision;
    reset.flush();
    if (version !== revision) return;
    current = next;
    choices = selectOptions(next.options);
    value = next.value ?? value ?? initial();
    render(next);
    frame(input, '', next.inputProps ?? {});
    nativeAttributes(input, next.inputProps ?? {});
    input.hidden = input.readOnly = true;
    input.disabled = Boolean(next.disabled);
    attribute(input, 'form', next.form);
    input.defaultValue = String(initial() ?? '');
    menu.style.maxHeight = getSize(next.menuMaxHeight ?? '');
    menu.style.overflow = next.menuMaxHeight === undefined ? '' : 'auto';
    const wasOpen = open();
    updateTrigger(next);
    if (version !== revision) return;
    display();
    if (wasOpen && open()) renderMenu(menu.matches(':focus-within'));
    if (version === revision) bind(next.ref, handle);
  }

  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      revision++;
      observer.disconnect();
      reset.destroy();
      root.removeEventListener('focusout', blur);
      clearTrigger();
      clearHandlers(input);
      menu.onclick =
        menu.onmousedown =
        menu.onmouseover =
        root.onkeydown =
          null;
      close();
      bind();
      root.remove();
    }
  };
}
