import { solidControl } from '../common/adapters/solid';
import { mountAppBar } from './dom';

export type { AppBarOptions } from './dom';
export const createAppBar = /* @__PURE__ */ solidControl(mountAppBar);
