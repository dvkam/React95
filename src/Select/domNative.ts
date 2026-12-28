import { createControlElements, setText } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import { nativeDefaults, type HydrateOptions } from '../common/hydration';
import {
  activeControls,
  attribute,
  clearHandlers,
  nativeAttributes
} from '../common/native';
import { observeReset } from '../common/observeReset';
import { claimPicker } from '../common/pickerFields';
import { createSelectFrame, type FrameOptions } from './domShared';
import {
  nativeOptions,
  type NativeRow,
  type NativeSelection,
  type SelectNativeGroup,
  type SelectNativeOption
} from './nativeOptions';
import {
  multipleSelection,
  restoreSelection,
  selectedChoices,
  type Selection
} from './nativeSelection';

type Events<T> = {
  onInput?: (selection: T, event: Event) => void;
  onChange?: (selection: T, event: Event) => void;
};

export type SelectNativeOptions = HydrateOptions &
  FrameOptions &
  NativeSelection<Events<SelectNativeOption>, Events<SelectNativeOption[]>> & {
    autoComplete?: string;
    required?: boolean;
    readOnly?: boolean;
    ref?: ElementRef<HTMLSelectElement>;
  };

function readOptions(field: HTMLSelectElement) {
  function read(node: HTMLOptionElement): SelectNativeOption {
    return {
      value: node.value,
      label: node.textContent,
      ...(node.disabled && { disabled: true })
    };
  }
  return Array.from(field.children, node => {
    if (node.localName === 'option') return read(node as HTMLOptionElement);
    const group = node as HTMLOptGroupElement;
    return {
      label: group.label,
      disabled: group.disabled,
      options: Array.from(group.children, child =>
        read(child as HTMLOptionElement)
      )
    } satisfies SelectNativeGroup;
  });
}

export function mountSelectNative(
  host: HTMLElement,
  options: SelectNativeOptions = {}
) {
  const { el } = createControlElements(host.ownerDocument);
  const claimed = claimPicker(host, options, 'div', 'kit95-select', node => {
    if (!node.hasAttribute('data-native')) return null;
    const field = node.querySelector<HTMLSelectElement>(
      ':scope > div.kit95-select__trigger > select.kit95-select__native'
    );
    return field &&
      field.multiple === Boolean(options.multiple) &&
      !field.querySelector(
        ':scope > :not(option,optgroup[label]),:scope > optgroup > :not(option)'
      ) &&
      field.nextElementSibling?.matches('div.kit95-select__button')
      ? field
      : null;
  });
  const { root, arrow, render } = createSelectFrame(host, true, claimed?.root);
  activeControls.add(root);
  const select = claimed?.field ?? el('select', 'kit95-select__native');
  const originals = new Set<HTMLOptionElement>();
  let nodes = new Map<string, HTMLOptionElement>();
  let groups = new Map<string, HTMLOptGroupElement>();
  const defaults = claimed && {
    ...claimed.appearance,
    ...nativeDefaults(select),
    // A multiple field always needs explicit array-valued callbacks.
    multiple: false as const,
    shadow: root.dataset['shadow'] !== 'false',
    readOnly:
      root.hasAttribute('data-readonly') ||
      select.getAttribute('aria-readonly') === 'true',
    options: readOptions(select)
  };
  if (claimed && defaults) {
    claimed.track(arrow);
    let index = 0;
    function remember({ key }: NativeRow) {
      const node = select.options.item(index++);
      if (node) {
        nodes.set(key, node);
        if (node.defaultSelected) originals.add(node);
        claimed?.track(node);
      }
    }
    nativeOptions(defaults.options).rows.forEach((row, i) => {
      if ('option' in row) remember(row);
      else {
        const group = select.children[i] as HTMLOptGroupElement;
        groups.set(row.key, group);
        claimed.track(group);
        row.children.forEach(remember);
      }
    });
  } else {
    const trigger = el('div', 'kit95-select__trigger');
    trigger.append(select, arrow);
    root.append(trigger);
    host.append(root);
  }
  const defaultOption = Array.from(originals).at(-1);
  const bind = createRefBinding<HTMLSelectElement>();
  let choices: SelectNativeOption[] = [];
  let current = options;
  let locked: Selection = -1;
  let initial: Selection = -1;
  let destroyed = false;
  const reset = observeReset(select, () => {
    locked = initial;
  });

  function reconcile(rows: NativeRow[]) {
    const retained = new Map<string, HTMLOptionElement>();
    const retainedGroups = new Map<string, HTMLOptGroupElement>();
    // Reading the live options collection after every insert makes the
    // browser rebuild it for each new row. Walk siblings instead.
    function place(parent: HTMLElement, items: NativeRow[]) {
      let last: Element | undefined;
      for (const row of items) {
        let node: HTMLOptionElement | HTMLOptGroupElement;
        if ('option' in row) {
          const existing = nodes.get(row.key);
          const option = existing ?? el('option');
          retained.set(row.key, option);
          node = option;
          // The key includes the value. Only a new node or an option with
          // implicit text as its value needs the attribute.
          if (!existing || (claimed && !option.hasAttribute('value')))
            option.value = row.option.value;
          setText(option, row.option.label ?? row.option.value);
          if (option.disabled !== Boolean(row.option.disabled))
            option.disabled = Boolean(row.option.disabled);
        } else {
          node = groups.get(row.key) ?? el('optgroup');
          retainedGroups.set(row.key, node);
          attribute(node, 'label', row.group.label);
          node.toggleAttribute('disabled', Boolean(row.group.disabled));
          place(node, row.children);
        }
        const before = last
          ? last.nextElementSibling
          : parent.firstElementChild;
        if (before !== node) parent.insertBefore(node, before);
        last = node;
      }
      while (parent.lastElementChild && parent.lastElementChild !== last)
        parent.lastElementChild.remove();
    }
    place(select, rows);
    nodes = retained;
    groups = retainedGroups;
  }

  function update(snapshot: SelectNativeOptions) {
    if (destroyed) return;
    reset.flush();
    const next = defaults ? { ...defaults, ...snapshot } : snapshot;
    current = next;
    render(next);
    nativeAttributes(select, next);
    attribute(select, 'name', next.name);
    attribute(select, 'form', next.form);
    attribute(select, 'autocomplete', next.autoComplete);
    select.toggleAttribute('disabled', Boolean(next.disabled));
    select.toggleAttribute('required', Boolean(next.required));
    root.toggleAttribute('data-readonly', Boolean(next.readOnly));
    attribute(select, 'aria-readonly', next.readOnly || undefined);

    const preserve =
      next.value === undefined && select.multiple === Boolean(next.multiple);
    const previous =
      preserve && !select.multiple
        ? select.options.item(select.selectedIndex)
        : null;
    select.toggleAttribute('multiple', Boolean(next.multiple));
    attribute(select, 'size', next.size);
    const list = nativeOptions(next.options);
    choices = list.choices;
    reconcile(list.rows);

    if (next.multiple) {
      const selection = multipleSelection(
        nodes.values(),
        next.value ?? next.defaultValue,
        preserve,
        originals
      );
      initial = selection.initial;
      locked = selection.live;
    } else {
      const value = next.value ?? next.defaultValue;
      // Native reset selects the last option marked as selected in the HTML.
      initial =
        value === undefined && defaultOption && select.contains(defaultOption)
          ? defaultOption.index
          : list.single(value ?? defaultOption?.value, select.size);
      locked = previous && select.contains(previous) ? previous.index : initial;
      // option.index scans earlier siblings. The map already has DOM order.
      let index = 0;
      for (const option of nodes.values()) {
        const selected = index++ === initial;
        if (option.defaultSelected !== selected)
          option.defaultSelected = selected;
      }
      restoreSelection(select, locked);
    }
    bind(next.ref, select);
  }

  function edit(event: Event) {
    reset.flush();
    if (select.matches(':disabled') || current.readOnly) {
      restoreSelection(select, locked);
      return;
    }
    const change = event.type === 'change';
    if (change && current.value === undefined)
      locked = current.multiple
        ? new Set(select.selectedOptions)
        : select.selectedIndex;
    const callback = change ? 'onChange' : 'onInput';
    if (current.multiple)
      current[callback]?.(selectedChoices(select, choices), event);
    else {
      const option = choices[select.selectedIndex];
      if (option) current[callback]?.(option, event);
    }
    if (!destroyed && change && current.value !== undefined)
      restoreSelection(select, locked);
  }
  select.oninput = select.onchange = edit;

  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      reset.destroy();
      clearHandlers(select);
      select.oninput = select.onchange = null;
      bind();
      activeControls.delete(root);
      if (claimed) {
        const chosen = new Set(select.selectedOptions);
        claimed.release(root);
        if (select.multiple) restoreSelection(select, chosen);
        else {
          const [option] = chosen;
          if (option && select.contains(option))
            select.selectedIndex = option.index;
        }
      } else root.remove();
    }
  };
}
