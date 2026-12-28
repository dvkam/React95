import { angularControl } from '../common/adapters/angular';
import { mountFilterBar } from './dom';

export type {
  FilterBarOptions,
  FilterBarItem,
  FilterBarAddConfig
} from './dom';
export const connectFilterBar = /* @__PURE__ */ angularControl(mountFilterBar);
