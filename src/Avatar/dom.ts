import { attribute, mountContainer, setChildren } from '../common/native';
import { setSize, type SizedOptions } from '../common/nativeLayout';

export type AvatarOptions = SizedOptions & {
  alt?: string;
  noBorder?: boolean;
  square?: boolean;
  src?: string;
};

export function mountAvatar(host: HTMLElement, options: AvatarOptions = {}) {
  const img = host.ownerDocument.createElement('img');
  return mountContainer(host, options, 'div', 'kit95-avatar', (root, next) => {
    setSize(root, '--kit95-avatar-size', next);
    root.toggleAttribute('data-image', Boolean(next.src));
    root.toggleAttribute('data-no-border', Boolean(next.noBorder));
    root.toggleAttribute('data-square', Boolean(next.square));
    attribute(img, 'src', next.src || undefined);
    img.alt = next.alt ?? '';
    setChildren(root, next.src ? img : next.children);
  });
}
