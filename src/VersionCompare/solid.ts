import { solidControl } from '../common/adapters/solid';
import { mountVersionCompare } from './dom';

export type { VersionCompareOptions } from './dom';
export const createVersionCompare =
  /* @__PURE__ */ solidControl(mountVersionCompare);
