import { fromAction } from 'svelte/attachments';

import {
  mountMenuList,
  mountMenuListItem,
  type MenuListOptions,
  type MenuListItemProps
} from './dom';

export type {
  MenuListOptions,
  MenuListItemProps,
  MenuListItemOptions
} from './dom';

export function attachMenuList(options: () => MenuListOptions) {
  return fromAction(mountMenuList, options);
}

export function attachMenuListItem(options: () => MenuListItemProps) {
  return fromAction(mountMenuListItem, options);
}
