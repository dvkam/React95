import { angularControl } from '../common/adapters/angular';
import { mountMenuList, mountMenuListItem } from './dom';

export type {
  MenuListOptions,
  MenuListItemProps,
  MenuListItemOptions
} from './dom';
export const connectMenuList = /* @__PURE__ */ angularControl(mountMenuList);

export const connectMenuListItem =
  /* @__PURE__ */ angularControl(mountMenuListItem);
