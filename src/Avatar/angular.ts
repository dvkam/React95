import { angularControl } from '../common/adapters/angular';
import { mountAvatar } from './dom';

export type { AvatarOptions } from './dom';
export const connectAvatar = /* @__PURE__ */ angularControl(mountAvatar);
