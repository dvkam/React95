import { solidControl } from '../common/adapters/solid';
import { mountPresenceGroup } from './dom';

export type { PresenceGroupOptions } from './dom';
export const createPresenceGroup =
  /* @__PURE__ */ solidControl(mountPresenceGroup);
