import { fromAction } from 'svelte/attachments';

import { mountAvatar, type AvatarOptions } from './dom';

export type { AvatarOptions } from './dom';

export function attachAvatar(options: () => AvatarOptions) {
  return fromAction(mountAvatar, options);
}
