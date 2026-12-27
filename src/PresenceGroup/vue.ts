import { vueControl } from '../common/adapters/vue';
import { mountPresenceGroup } from './dom';

export type { PresenceGroupOptions } from './dom';
export const PresenceGroup = /* @__PURE__ */ vueControl(
  'PresenceGroup',
  mountPresenceGroup
);
