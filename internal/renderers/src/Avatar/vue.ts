import { vueControl } from '../common/adapters/vue';
import { mountAvatar } from './dom';

export type { AvatarOptions } from './dom';
export const Avatar = /* @__PURE__ */ vueControl('Avatar', mountAvatar);
