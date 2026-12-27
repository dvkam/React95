import { createLayoutCompat } from '../common/layoutCompat';
import {
  AVATAR_CLASS_NAME,
  Avatar as BaseAvatar,
  type AvatarProps
} from './Avatar';

import avatarCss from './Avatar.css?raw';

const Avatar = /* @__PURE__ */ createLayoutCompat<HTMLDivElement, AvatarProps>({
  Component: BaseAvatar,
  rawCss: avatarCss,
  className: AVATAR_CLASS_NAME,
  themeKeys: ['borderDark', 'borderLightest', 'material'],
  displayName: 'Avatar'
});

export { AVATAR_CLASS_NAME, Avatar, type AvatarProps };
