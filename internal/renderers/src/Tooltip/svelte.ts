import { fromAction } from 'svelte/attachments';

import { mountTooltip, type TooltipOptions } from './dom';

export type { TooltipOptions } from './dom';

export function attachTooltip(options: () => TooltipOptions) {
  return fromAction(mountTooltip, options);
}
