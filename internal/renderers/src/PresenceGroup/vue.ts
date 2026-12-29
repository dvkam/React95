import { vueControl } from '../common/adapters/vue';
import { mountPresenceGroup } from './dom';

export type {
  PresenceConnection,
  PresenceGroupOptions,
  PresencePerson,
  PresenceRefreshResult,
  PresenceState
} from './dom';
export const PresenceGroup = /* @__PURE__ */ vueControl(
  'PresenceGroup',
  mountPresenceGroup
);
