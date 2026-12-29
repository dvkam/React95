import { vueControl } from '../common/adapters/vue';
import { mountFilterBar } from './dom';

export type {
  FilterBarOptions,
  FilterBarItem,
  FilterBarAddConfig
} from './dom';
export const FilterBar = /* @__PURE__ */ vueControl(
  'FilterBar',
  mountFilterBar
);
