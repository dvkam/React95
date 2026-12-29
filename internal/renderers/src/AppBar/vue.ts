import { vueControl } from '../common/adapters/vue';
import { mountAppBar } from './dom';

export type { AppBarOptions } from './dom';
export const AppBar = /* @__PURE__ */ vueControl('AppBar', mountAppBar);
