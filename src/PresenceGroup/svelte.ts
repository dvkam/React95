import { fromAction } from 'svelte/attachments';

import { mountPresenceGroup, type PresenceGroupOptions } from './dom';

export type { PresenceGroupOptions } from './dom';

export function attachPresenceGroup(options: () => PresenceGroupOptions) {
  return fromAction(mountPresenceGroup, options);
}
