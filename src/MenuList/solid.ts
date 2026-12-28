import { solidControl } from '../common/adapters/solid';
import { mountMenuList } from './dom';

export type { MenuListOptions } from './dom';
export const createMenuList = /* @__PURE__ */ solidControl(mountMenuList);
