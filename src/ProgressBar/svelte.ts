import { fromAction } from 'svelte/attachments';

import { mountProgressBar, type ProgressBarOptions } from './dom';

export type { ProgressBarOptions } from './dom';

export function attachProgressBar(options: () => ProgressBarOptions) {
  return fromAction(mountProgressBar, options);
}
