import { angularControl } from '../common/adapters/angular';
import { mountPresenceGroup } from './dom';

export type {
  PresenceConnection,
  PresenceGroupOptions,
  PresencePerson,
  PresenceRefreshResult,
  PresenceState
} from './dom';
export const connectPresenceGroup =
  /* @__PURE__ */ angularControl(mountPresenceGroup);
