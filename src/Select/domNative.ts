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
import type { SelectOption } from './core';
import { createSelectFrame, type SelectFieldOptions } from './domShared';
import { keyedOptions, selectOptions } from './options';

export type SelectNativeOptions = HydrateOptions &
  SelectFieldOptions<string> & {
    options?: readonly (SelectOption<string> | null | undefined)[];
    autoComplete?: string;
    required?: boolean;
    ref?: ElementRef<HTMLSelectElement>;
  };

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
      !field.multiple &&
      !field.querySelector(':scope > :not(option)') &&
      field.nextElementSibling?.matches('div.kit95-select__button')
      ? field
      : null;
  });
  const { root, arrow, render } = createSelectFrame(host, true, claimed?.root);
  activeControls.add(root);
  const select = claimed?.field ?? el('select', 'kit95-select__native');
  if (claimed) claimed.track(arrow);
  else {
    const trigger = el('div', 'kit95-select__trigger');
    trigger.append(select, arrow);
    root.append(trigger);
    host.append(root);
  }
  const bind = createRefBinding<HTMLSelectElement>();
  let nodes = new Map<string, HTMLOptionElement>();
  const initialOptions = Array.from(select.options, node => ({
    value: node.value,
    label: node.textContent
  }));
  const defaultOption = Array.from(select.options).findLast(
    node => node.defaultSelected
  );
  const defaults = claimed && {
    ...claimed.appearance,
    ...nativeDefaults(select),
    shadow: root.dataset['shadow'] !== 'false',
    readOnly:
      root.hasAttribute('data-readonly') ||
      select.getAttribute('aria-readonly') === 'true',
    options: initialOptions
  };
  if (claimed) {
    keyedOptions(initialOptions).forEach(({ key }, index) => {
      const option = select.options.item(index);
      if (option) {
        nodes.set(key, option);
        claimed.track(option);
      }
    });
  }
  let choices: SelectOption<string>[] = [];
  let current = options;
  let locked = -1;
  let resetIndex = -1;
  let destroyed = false;
  const reset = observeReset(select, () => {
    locked = resetIndex;
  });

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

    const previous = select.options.item(select.selectedIndex);
    choices = selectOptions(next.options);
    const retained = new Map<string, HTMLOptionElement>();
    // Reading the live options collection after every insert makes the
    // browser rebuild it for each new row. Walk siblings instead.
    let before = select.firstElementChild;
    keyedOptions(choices).forEach(({ key, option }) => {
      const node = nodes.get(key) ?? el('option');
      retained.set(key, node);
      attribute(node, 'value', option.value);
      setText(node, option.label ?? option.value);
      if (before === node) before = node.nextElementSibling;
      else select.insertBefore(node, before);
    });
    while (before) {
      const extra = before;
      before = before.nextElementSibling;
      extra.remove();
    }
    nodes = retained;

    const initial = next.value ?? next.defaultValue;
    // A native reset selects the last defaultSelected node, even when
    // several options have the same value.
    const match =
      initial === undefined && defaultOption?.parentNode === select
        ? defaultOption.index
        : choices.findIndex(
            option => option.value === (initial ?? defaultOption?.value)
          );
    resetIndex = choices.length ? Math.max(0, match) : -1;
    locked =
      next.value === undefined && previous?.parentNode === select
        ? previous.index
        : resetIndex;

    // Updating defaultSelected can also change the live selection.
    // option.index scans earlier siblings. The map already has DOM order.
    let index = 0;
    for (const option of nodes.values()) {
      const initialSelection = index++ === resetIndex;
      if (option.defaultSelected !== initialSelection)
        option.defaultSelected = initialSelection;
    }
    if (select.selectedIndex !== locked) select.selectedIndex = locked;
    bind(next.ref, select);
  }

  select.onchange = event => {
    reset.flush();
    const option = choices[select.selectedIndex];
    if (!select.matches(':disabled') && !current.readOnly && option) {
      if (current.value === undefined) locked = select.selectedIndex;
      current.onChange?.(option, event);
    }
    if (!destroyed && select.selectedIndex !== locked)
      select.selectedIndex = locked;
  };

  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      reset.destroy();
      clearHandlers(select);
      select.onchange = null;
      bind();
      activeControls.delete(root);
      if (claimed) {
        const chosen = select.options.item(select.selectedIndex);
        claimed.release(root);
        if (chosen?.parentNode === select) select.selectedIndex = chosen.index;
      } else root.remove();
    }
  };
}
