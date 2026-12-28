import { solidControl } from '../common/adapters/solid';
import { mountVersionCompare } from './dom';

export type { VersionCompareOptions, VersionCompareSide } from './dom';
export const createVersionCompare =
  /* @__PURE__ */ solidControl(mountVersionCompare);
