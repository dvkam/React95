import type { TabDescriptor, TabAttributeOptions } from './core';

export function isTabDisabled(
  tab: Pick<TabDescriptor, 'disabled' | 'ariaDisabled'>
): boolean {
  return (
    Boolean(tab.disabled) ||
    tab.ariaDisabled === true ||
    tab.ariaDisabled === 'true'
  );
}

export function isTabEnabled(
  tab: Pick<TabDescriptor, 'disabled' | 'ariaDisabled' | 'hidden'>
): boolean {
  return !isTabDisabled(tab) && !tab.hidden;
}

export function getTabIds(
  idPrefix: string | undefined,
  index: number,
  id: string | undefined,
  panelId: string | undefined
) {
  const tab = id ?? (idPrefix ? `${idPrefix}-tab-${index}` : undefined);
  const panel =
    panelId ?? (idPrefix ? `${idPrefix}-panel-${index}` : undefined);
  return {
    ...(tab !== undefined && { id: tab }),
    ...(panel !== undefined && { panelId: panel })
  };
}

export function mapTabRows<TItem extends TabDescriptor, TResult>(
  items: readonly TItem[],
  value: unknown,
  rows: number,
  render: (
    item: TItem,
    selected: boolean,
    tabIndex: 0 | -1,
    rowIndex: number,
    columnIndex: number
  ) => TResult
) {
  const count = Number.isFinite(rows) ? Math.max(1, Math.floor(rows)) : 1;
  const selected = (item: TItem) => item.value === value;
  const activeIndex = items.findIndex(
    item => selected(item) && isTabEnabled(item)
  );
  const current = activeIndex < 0 ? items.findIndex(isTabEnabled) : activeIndex;
  const logicalRows = [];
  let offset = 0;
  for (let index = 0; index < count; index++) {
    const size = Math.ceil((items.length - offset) / (count - index));
    const row = items.slice(offset, offset + size);
    logicalRows.push({
      index,
      hasSelected: row.some(selected),
      tabs: row.map((item, column) =>
        render(
          item,
          selected(item),
          offset + column === current ? 0 : -1,
          index,
          column
        )
      )
    });
    offset += size;
  }
  const orderedRows = [...logicalRows];
  const active = orderedRows.findIndex(row => row.hasSelected);
  if (active >= 0) orderedRows.push(...orderedRows.splice(active, 1));
  return { logicalRows, orderedRows };
}

export function getTabControlAttributes(
  {
    disabled,
    ariaDisabled,
    type,
    href
  }: {
    disabled: boolean;
    ariaDisabled?: TabDescriptor['ariaDisabled'];
    type: TabAttributeOptions['type'];
    href: TabAttributeOptions['href'];
  },
  selected: boolean,
  isDisabled: boolean,
  nativeButton: boolean,
  nonButtonIntrinsic: boolean
) {
  return {
    type: type ?? (nativeButton ? 'button' : undefined),
    href: isDisabled ? undefined : href,
    disabled: (!nonButtonIntrinsic && disabled) || undefined,
    'aria-disabled':
      ariaDisabled !== undefined
        ? (`${ariaDisabled}` as const)
        : !nativeButton && disabled
          ? ('true' as const)
          : undefined,
    'data-disabled': disabled ? ('' as const) : undefined,
    'aria-selected': `${selected}` as const
  };
}

// Both DOM elements and framework descriptors navigate in logical row order.
// Callers omit inaccessible tabs and empty rows before resolving a key.
export function nextInRows<T>(
  rows: T[][],
  matches: (item: T) => boolean,
  key: string,
  vertical: boolean,
  rtl: boolean
): T | undefined {
  const tabs = rows.flat();
  const index = tabs.findIndex(matches);
  if (index < 0) return;
  if (key === 'Home') return tabs[0];
  if (key === 'End') return tabs.at(-1);
  const direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  const upDown = key === 'ArrowUp' || key === 'ArrowDown';
  if (upDown && rows.length > 1) {
    const row = rows.findIndex(items => items.some(matches));
    const adjacent = rows.at((row + direction) % rows.length);
    const column = rows[row]?.findIndex(matches) ?? 0;
    return adjacent?.[column] ?? adjacent?.at(-1);
  }
  if (upDown && !vertical) return;
  return tabs.at(
    (index + (rtl && !upDown ? -direction : direction)) % tabs.length
  );
}
