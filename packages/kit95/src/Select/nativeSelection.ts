import type { SelectNativeOption } from './nativeOptions';

export type Selection = number | Set<HTMLOptionElement>;

export function selectedChoices(
  field: HTMLSelectElement,
  choices: SelectNativeOption[]
) {
  const nodes = field.options;
  return choices.filter((_, index) => nodes[index]?.selected);
}

export function restoreSelection(
  field: HTMLSelectElement,
  selection: Selection
) {
  if (typeof selection === 'number') {
    const select = field;
    if (select.selectedIndex !== selection) select.selectedIndex = selection;
  } else {
    for (const option of field.options) {
      const selected = selection.has(option);
      if (option.selected !== selected) option.selected = selected;
    }
  }
}

// Changing defaultSelected can affect the live choice. Preserve each edited
// row separately, including rows that have the same submitted value.
export function multipleSelection(
  nodes: Iterable<HTMLOptionElement>,
  values: readonly string[] | undefined,
  preserve: boolean,
  original?: Set<HTMLOptionElement>
) {
  const defaults = values && new Set(values);
  const initial = new Set<HTMLOptionElement>();
  const live = new Set<HTMLOptionElement>();
  for (const option of nodes) {
    const reset = defaults?.has(option.value) ?? original?.has(option) ?? false;
    const selected = preserve ? option.selected : reset;
    if (option.defaultSelected !== reset) option.defaultSelected = reset;
    if (option.selected !== selected) option.selected = selected;
    if (reset) initial.add(option);
    if (selected) live.add(option);
  }
  return { initial, live };
}
