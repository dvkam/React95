import { fromAction } from 'svelte/attachments';

import { mountFrame, type FrameOptions } from './dom';

export type { FrameOptions } from './dom';

export function attachFrame(options: () => FrameOptions) {
  return fromAction(mountFrame, options);
}
