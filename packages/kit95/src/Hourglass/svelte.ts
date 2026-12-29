import { fromAction } from 'svelte/attachments';

import { mountHourglass, type HourglassOptions } from './dom';

export type { HourglassOptions } from './dom';

export function attachHourglass(options: () => HourglassOptions) {
  return fromAction(mountHourglass, options);
}
