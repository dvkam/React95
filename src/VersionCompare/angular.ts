import { angularEventControl } from '../common/adapters/angular';
import { mountVersionCompare } from './dom';

export type { VersionCompareOptions, VersionCompareSide } from './dom';
export const connectVersionCompare = /* @__PURE__ */ angularEventControl(
  mountVersionCompare,
  'onRevealChange'
);
