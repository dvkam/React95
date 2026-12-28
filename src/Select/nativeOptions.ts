import type { SelectOption } from './core';

export type SelectNativeOption = SelectOption<string> & {
  disabled?: boolean;
};

type Options<T> = readonly (T | null | undefined)[];

export type SelectNativeGroup = {
  label: string;
  disabled?: boolean;
  options: Options<SelectNativeOption>;
};

type Items = Options<SelectNativeOption | SelectNativeGroup>;

export type NativeSelection<Single = unknown, Multiple = unknown> = {
  options?: Items;
  size?: number;
} & (
  | ({ multiple?: false; value?: string; defaultValue?: string } & Single)
  | ({
      multiple: true;
      value?: readonly string[];
      defaultValue?: readonly string[];
    } & Multiple)
);

type OptionRow = { key: string; option: SelectNativeOption };
export type NativeRow =
  | OptionRow
  | { key: string; group: SelectNativeGroup; children: OptionRow[] };

// Equal values keep their ordinal within that value across inserts and moves.
// The browser counts options across all groups when it reports selectedIndex.
export function nativeOptions(items: Items = []) {
  const choices: SelectNativeOption[] = [];
  const rows: NativeRow[] = [];
  const values = new Map<string, number>();
  const groups = new Map<string, number>();
  let first = -1;
  function key(counts: Map<string, number>, value: string) {
    const count = counts.get(value) ?? 0;
    counts.set(value, count + 1);
    return count + '-' + value;
  }
  function add(row: NativeRow[], option: SelectNativeOption, disabled = false) {
    if (first < 0 && !disabled && !option.disabled) first = choices.length;
    choices.push(option);
    row.push({ key: key(values, option.value), option });
  }
  for (const item of items) {
    if (item == null) continue;
    if (!('value' in item)) {
      const children: OptionRow[] = [];
      for (const option of item.options)
        if (option) add(children, option, item.disabled);
      rows.push({
        key: 'group-' + key(groups, item.label),
        group: item,
        children
      });
    } else add(rows, item);
  }
  function single(value: string | undefined, size?: number) {
    if (value === undefined) return (size ?? 1) > 1 ? -1 : first;
    const match = choices.findIndex(option => option.value === value);
    return match < 0 ? first : match;
  }
  return { choices, rows, single };
}
