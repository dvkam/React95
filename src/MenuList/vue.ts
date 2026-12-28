import { vueControl } from '../common/adapters/vue';
import { mountMenuList, mountMenuListItem } from './dom';

export type {
  MenuListOptions,
  MenuListItemProps,
  MenuListItemOptions
} from './dom';
export const MenuList = /* @__PURE__ */ vueControl('MenuList', mountMenuList);

export const MenuListItem = /* @__PURE__ */ vueControl(
  'MenuListItem',
  mountMenuListItem
);
