import { angularControl } from '../common/adapters/angular';
import { mountVersionCompare } from './dom';

export type { VersionCompareOptions } from './dom';
export const connectVersionCompare =
  /* @__PURE__ */ angularControl(mountVersionCompare);
