import type { SelectOption } from './core';

export function selectOptions<T>(
  options?: readonly (SelectOption<T> | null | undefined)[]
) {
  return options?.filter(option => option != null) ?? [];
}

// Equal values get a stable ordinal within that value instead of a list index.
export function keyedOptions(options: readonly SelectOption<string>[]) {
  const occurrences = new Map<string, number>();
  return options.map(option => {
    const count = occurrences.get(option.value) ?? 0;
    occurrences.set(option.value, count + 1);
    return { key: `${count}-${option.value}`, option };
  });
}

// Scroll only the popup. A combobox keeps DOM focus on the trigger.
export function revealOption(menu: HTMLElement, row: HTMLElement) {
  const end = row.offsetTop + row.offsetHeight;
  if (row.offsetTop < menu.scrollTop) menu.scrollTo(0, row.offsetTop);
  else if (end > menu.scrollTop + menu.clientHeight)
    menu.scrollTo(0, end - menu.clientHeight);
}
