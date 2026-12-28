import { fromAction } from 'svelte/attachments';

import { mountVersionCompare, type VersionCompareOptions } from './dom';

export type { VersionCompareOptions, VersionCompareSide } from './dom';

export function attachVersionCompare(options: () => VersionCompareOptions) {
  return fromAction(mountVersionCompare, options);
}
