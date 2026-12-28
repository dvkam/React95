import { angularControl } from '../common/adapters/angular';
import { mountAppBar } from './dom';

export type { AppBarOptions } from './dom';
export const connectAppBar = /* @__PURE__ */ angularControl(mountAppBar);
