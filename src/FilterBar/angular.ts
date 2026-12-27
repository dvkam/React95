import { angularControl } from '../common/adapters/angular';
import { mountFilterBar } from './dom';

export type { FilterBarOptions } from './dom';
export const connectFilterBar = /* @__PURE__ */ angularControl(mountFilterBar);
