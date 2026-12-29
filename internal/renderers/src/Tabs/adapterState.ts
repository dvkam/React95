import {
  createTabsState,
  type TabDescriptor,
  type TabsOrientation
} from './core';

export function createAdapterState<T, TItem extends TabDescriptor<T>>({
  items,
  value,
  rows,
  orientation,
  idPrefix
}: {
  items: readonly TItem[];
  value: T | undefined;
  rows: number | undefined;
  orientation: TabsOrientation | undefined;
  idPrefix: string | undefined;
}) {
  return createTabsState<T, TItem>({
    items,
    ...(value !== undefined && { value }),
    ...(rows !== undefined && { rows }),
    ...(orientation !== undefined && { orientation }),
    ...(idPrefix !== undefined && { idPrefix })
  });
}
