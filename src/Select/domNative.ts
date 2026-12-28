import { createControlElements, setText } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import { attribute, clearHandlers, nativeAttributes } from '../common/native';
import { observeReset } from '../common/pickerFields';
import type { SelectOption } from './core';
import { createSelectFrame, type SelectFieldOptions } from './domShared';
import { keyedOptions, selectOptions } from './options';

export type SelectNativeOptions = SelectFieldOptions<string> & {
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
  const { root, arrow, render } = createSelectFrame(host, true);
  const trigger = el('div', 'kit95-select__trigger');
  const select = el('select', 'kit95-select__native');
  trigger.append(select, arrow);
  root.append(trigger);
  host.append(root);
  const bind = createRefBinding<HTMLSelectElement>();
  let nodes = new Map<string, HTMLOptionElement>();
  let choices: SelectOption<string>[] = [];
  let current = options;
  let locked = -1;
  let resetIndex = -1;
  let destroyed = false;
  const reset = observeReset(select, () => {
    locked = resetIndex;
  });

  function update(next: SelectNativeOptions) {
    if (destroyed) return;
    reset.flush();
    current = next;
    render(next);
    nativeAttributes(select, next);
    attribute(select, 'name', next.name);
    attribute(select, 'form', next.form);
    attribute(select, 'autocomplete', next.autoComplete);
    select.disabled = Boolean(next.disabled);
    select.required = Boolean(next.required);

    const previous = select.options.item(select.selectedIndex);
    choices = selectOptions(next.options);
    const retained = new Map<string, HTMLOptionElement>();
    keyedOptions(choices).forEach(({ key, option }, index) => {
      const node = nodes.get(key) ?? el('option');
      retained.set(key, node);
      attribute(node, 'value', option.value);
      setText(node, option.label ?? option.value);
      const before = select.options.item(index);
      if (before !== node) select.insertBefore(node, before);
    });
    while (select.options.length > choices.length)
      select.remove(choices.length);
    nodes = retained;

    const initial = next.value ?? next.defaultValue;
    const match = choices.findIndex(option => option.value === initial);
    resetIndex = choices.length ? Math.max(0, match) : -1;
    locked =
      next.value === undefined && previous?.parentNode === select
        ? previous.index
        : resetIndex;

    // Updating defaultSelected can also change the live selection.
    for (const option of select.options) {
      const initialSelection = option.index === resetIndex;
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
      root.remove();
    }
  };
}
