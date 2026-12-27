import { angularControl } from '../common/adapters/angular';
import { mountPresenceGroup } from './dom';

export type { PresenceGroupOptions } from './dom';
export const connectPresenceGroup =
  /* @__PURE__ */ angularControl(mountPresenceGroup);
