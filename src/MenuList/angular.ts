import { angularControl } from '../common/adapters/angular';
import { mountMenuList } from './dom';

export type { MenuListOptions } from './dom';
export const connectMenuList = /* @__PURE__ */ angularControl(mountMenuList);
