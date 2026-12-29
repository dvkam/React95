import { vueControl } from '../common/adapters/vue';
import { mountVersionCompare } from './dom';

export type { VersionCompareOptions, VersionCompareSide } from './dom';
export const VersionCompare = /* @__PURE__ */ vueControl(
  'VersionCompare',
  mountVersionCompare
);
