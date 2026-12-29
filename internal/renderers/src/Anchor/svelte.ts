import { fromAction } from 'svelte/attachments';

import { mountAnchor, type AnchorOptions } from './dom';

export type { AnchorOptions } from './dom';

export function attachAnchor(options: () => AnchorOptions) {
  return fromAction(mountAnchor, options);
}
