import { solidControl } from '../common/adapters/solid';
import { mountFilterBar } from './dom';

export type {
  FilterBarOptions,
  FilterBarItem,
  FilterBarAddConfig
} from './dom';
export const createFilterBar = /* @__PURE__ */ solidControl(mountFilterBar);
