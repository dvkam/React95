import { fromAction } from 'svelte/attachments';

import { mountMenuList, type MenuListOptions } from './dom';

export type { MenuListOptions } from './dom';

export function attachMenuList(options: () => MenuListOptions) {
  return fromAction(mountMenuList, options);
}
