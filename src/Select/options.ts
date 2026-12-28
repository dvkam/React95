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
