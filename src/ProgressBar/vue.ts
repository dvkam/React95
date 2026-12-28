import { vueControl } from '../common/adapters/vue';
import { mountProgressBar } from './dom';

export type { ProgressBarOptions } from './dom';
export const ProgressBar = /* @__PURE__ */ vueControl(
  'ProgressBar',
  mountProgressBar
);
