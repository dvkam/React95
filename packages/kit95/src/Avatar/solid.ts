import { solidControl } from '../common/adapters/solid';
import { mountAvatar } from './dom';

export type { AvatarOptions } from './dom';
export const createAvatar = /* @__PURE__ */ solidControl(mountAvatar);
