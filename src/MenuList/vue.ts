import { vueControl } from '../common/adapters/vue';
import { mountMenuList } from './dom';

export type { MenuListOptions } from './dom';
export const MenuList = /* @__PURE__ */ vueControl('MenuList', mountMenuList);
