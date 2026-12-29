import { fromAction } from 'svelte/attachments';

import { mountScrollView, type ScrollViewOptions } from './dom';

export type { ScrollViewOptions } from './dom';

export function attachScrollView(options: () => ScrollViewOptions) {
  return fromAction(mountScrollView, options);
}
