import { fromAction } from 'svelte/attachments';

import { mountPresenceGroup, type PresenceGroupOptions } from './dom';

export type {
  PresenceConnection,
  PresenceGroupOptions,
  PresencePerson,
  PresenceRefreshResult,
  PresenceState
} from './dom';

export function attachPresenceGroup(options: () => PresenceGroupOptions) {
  return fromAction(mountPresenceGroup, options);
}
