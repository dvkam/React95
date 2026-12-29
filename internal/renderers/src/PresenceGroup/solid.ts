import { solidControl } from '../common/adapters/solid';
import { mountPresenceGroup } from './dom';

export type {
  PresenceConnection,
  PresenceGroupOptions,
  PresencePerson,
  PresenceRefreshResult,
  PresenceState
} from './dom';
export const createPresenceGroup =
  /* @__PURE__ */ solidControl(mountPresenceGroup);
