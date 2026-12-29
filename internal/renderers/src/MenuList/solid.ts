import { solidControl } from '../common/adapters/solid';
import { mountMenuList, mountMenuListItem } from './dom';

export type {
  MenuListOptions,
  MenuListItemProps,
  MenuListItemOptions
} from './dom';
export const createMenuList = /* @__PURE__ */ solidControl(mountMenuList);

export const createMenuListItem =
  /* @__PURE__ */ solidControl(mountMenuListItem);
