import { createControlElements, setText } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import { generatedId } from '../common/generatedId';
import { isComposing } from '../common/isComposing';
import {
  attribute,
  clearHandlers,
  frame,
  nativeAttributes,
  type Content,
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
import { observeSelectFieldsets } from './fieldset';
import { createCloseGuard, revealOption, selectOptions } from './options';

export { mountSelectNative, type SelectNativeOptions } from './domNative';
export type { SelectNativeGroup, SelectNativeOption } from './nativeOptions';
export type { SelectOption } from './core';

export type SelectValue = string | number;
type Option = SelectOption<SelectValue>;

export type SelectRef = {
  readonly node: HTMLInputElement;
  readonly value: string;
  focus: (options?: FocusOptions) => void;
};

export type SelectOptions<T extends SelectValue = SelectValue> =
  SelectFieldOptions<T> & {
    options?: readonly (SelectOption<T> | null | undefined)[];
    as?: keyof HTMLElementTagNameMap;
    ref?: ElementRef<SelectRef>;
    inputProps?: NativeOptions;
    labelId?: string;
    open?: boolean;
    menuMaxHeight?: number | string;
    formatDisplay?(option: SelectOption<T>): Content;
    formatOption?(option: SelectOption<T>): Content;
    onMouseDown?: (event: MouseEvent) => void;
    onOpen?: (event: Event) => void;
    onClose?: (event: Event) => void;
  };

function showContent(node: HTMLElement, child: Content) {
  if (typeof child === 'object') {
    if (node.firstChild !== child || node.lastChild !== child)
      node.replaceChildren(child);
  } else if (node.firstElementChild) node.replaceChildren(String(child));
  else setText(node, String(child));
}

export function mountSelect<T extends SelectValue = SelectValue>(
  host: HTMLElement,
  options: SelectOptions<T> = {}
) {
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
  menu.id = generatedId('select');
  menu.tabIndex = -1;
  // Each snapshot supplies its own callbacks and options. A later update
  // can switch the entire list between strings and numbers.
  let current: SelectOptions = options;
  let choices: Option[] = [];
  const initial = () =>
    current.value ??
    current.defaultValue ??
    choices.find(option => !option.disabled)?.value;
  let value: SelectValue | undefined;
  let active: Option | undefined;
  let prefix = '';
  let lastKey = 0;
  let destroyed = false;
  let revision = 0;
  const isDisabled = () => input.matches(':disabled');
  const enabled = () => !current.readOnly && !isDisabled();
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
      ? (selectedOption.label ?? String(selectedOption.value))
      : '';
    const rendered =
      selectedOption && current.formatDisplay
        ? current.formatDisplay(selectedOption)
        : label;
    showContent(content, rendered);
    const menuLabel = typeof rendered === 'object' ? label : String(rendered);
    input.value = String(value ?? '');
    attribute(input, 'name', value === undefined ? undefined : current.name);
    attribute(
      menu,
      'aria-label',
      trigger.getAttribute('aria-label') ??
        (trigger.hasAttribute('aria-labelledby') ? undefined : menuLabel)
    );
  }

  type Row = {
    node: HTMLDivElement;
    value: SelectValue;
    label: string;
    disabled: boolean;
    selected: boolean;
  };
  const rows: Row[] = [];
  let wasFormatted = false;
  let highlighted: HTMLDivElement | undefined;
  function activate(index: number, focus = true) {
    active = choices[index];
    const previous = highlighted;
    const node = rows[index]?.node;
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
      // Only a highlighted combobox row needs a target ID.
      if (node && !node.id) node.id = menu.id + '-' + index;
      attribute(trigger, 'aria-activedescendant', node?.id);
      if (focus && node) revealOption(menu, node);
    } else if (focus) (node ?? menu).focus();
  }

  function renderMenu(focus: boolean) {
    const state = getSelectState(choices, value, active);
    const formatted = current.formatOption !== undefined;
    choices.forEach((option, index) => {
      const row = rows[index];
      const label = option.label ?? String(option.value);
      const selected = index === state.selectedIndex;
      const disabled = Boolean(option.disabled);
      // A caller can edit a label in place. Compare the rendered fields.
      // Custom content can depend on external state.
      if (
        row &&
        !formatted &&
        !wasFormatted &&
        row.value === option.value &&
        row.label === label &&
        row.disabled === disabled &&
        row.selected === selected
      )
        return;
      const node = row?.node ?? el('div', 'kit95-select__option');
      if (!row) {
        node.role = 'option';
        node.tabIndex = -1;
        node.dataset['index'] = String(index);
        menu.append(node);
      }
      showContent(node, current.formatOption?.(option) ?? label);
      if (formatted || wasFormatted)
        attribute(node, 'aria-label', formatted ? label : undefined);
      if (disabled || row?.disabled)
        attribute(node, 'aria-disabled', disabled || undefined);
      attribute(node, 'data-value', String(option.value));
      attribute(node, 'aria-selected', selected);
      rows[index] = { node, label, disabled, selected, value: option.value };
    });
    wasFormatted = formatted;
    activate(state.activeIndex, focus);
    for (const row of rows.splice(choices.length)) row.node.remove();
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
  const canRequestClose = createCloseGuard();
  let restoreFocus = true;
  function close(event?: Event, focus = false) {
    if (!open()) return;
    if (event && current.open !== undefined) {
      if (combobox() && !focus && !canRequestClose(event.type)) return;
      restoreFocus = focus;
    } else {
      active = undefined;
      prefix = '';
      doc.removeEventListener('mousedown', outside);
      menu.remove();
      reflectOpen();
      const returnToTrigger = focus && restoreFocus;
      restoreFocus = true;
      if (returnToTrigger) trigger.focus({ preventScroll: true });
    }
    if (!destroyed && event) current.onClose?.(event);
  }
  function select(index: number, event: Event) {
    const option = choices[index];
    if (!option || option.disabled || value === option.value) return;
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
    if (event.defaultPrevented || event.button !== 0 || !enabled()) return;
    event.preventDefault();
    reset.flush();
    if (open()) close(event, true);
    else {
      trigger.focus({ preventScroll: true });
      if (!destroyed && enabled() && !open()) show(event);
    }
  }
  function optionIndex(event: MouseEvent) {
    const target = event.target;
    if (!target || !('closest' in target)) return -1;
    const row = (target as Element).closest<HTMLElement>(
      '.kit95-select__option'
    );
    const index = Number(row?.dataset['index']);
    return row && row === rows[index]?.node ? index : -1;
  }
  menu.onmousedown = event => {
    if (combobox() || choices[optionIndex(event)]?.disabled)
      event.preventDefault();
  };
  menu.onmouseover = event => {
    if (!enabled()) return;
    const index = optionIndex(event);
    if (index >= 0 && !choices[index]?.disabled) activate(index, false);
  };
  menu.onclick = event => {
    if (event.defaultPrevented || !enabled()) return;
    reset.flush();
    const index = optionIndex(event);
    if (index < 0 || choices[index]?.disabled || !open()) return;
    if (current.open) activate(index);
    if (!destroyed) select(index, event);
    if (!destroyed) close(event, true);
  };
  function blur(event: FocusEvent) {
    if (
      (current.open === undefined || combobox()) &&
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
        !isComposing(event) &&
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
          moveSelectIndex(action.move, choices, activeIndex, selectedIndex)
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
    const disabled = isDisabled();
    const interactive = !disabled && !current.readOnly;
    root.toggleAttribute('data-disabled', disabled);
    arrow.toggleAttribute('data-disabled', disabled);
    const tabIndex = current.tabIndex ?? (current.readOnly ? -1 : 0);
    attribute(trigger, 'tabindex', disabled ? undefined : tabIndex);
    trigger.setAttribute('aria-disabled', String(!interactive));
    if (trigger.localName === 'button')
      trigger.toggleAttribute('disabled', !interactive);
    if (!interactive || current.open === false)
      close(undefined, interactive && menu.matches(':focus-within'));
    else if (current.open && !open()) showMenu(trigger.matches(':focus'));
  }
  const stopObserving = observeSelectFieldsets(input, syncDisabled);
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
      if (isDisabled()) return;
      current.onMouseDown?.(event);
      if (!destroyed && trigger === event.currentTarget) toggle(event);
    };
    trigger.onclick = event => {
      if (isDisabled()) return;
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

  function update<U extends SelectValue = SelectValue>(
    next: SelectOptions<U> = {}
  ) {
    if (destroyed) return;
    const version = ++revision;
    reset.flush();
    if (version !== revision) return;
    current = next;
    choices = selectOptions(next.options);
    const resetValue = initial();
    // Loading choices changes the reset default without selecting an item.
    value = version === 1 ? resetValue : (next.value ?? value);
    render(next);
    frame(input, '', next.inputProps ?? {});
    nativeAttributes(input, next.inputProps ?? {});
    input.hidden = input.readOnly = true;
    input.disabled = Boolean(next.disabled);
    attribute(input, 'form', next.form);
    input.defaultValue = String(resetValue ?? '');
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
      stopObserving?.();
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
