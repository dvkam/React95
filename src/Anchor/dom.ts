import {
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';
import { linkAttributes, type LinkOptions } from '../common/nativeLink';

export type AnchorOptions = ContainerOptions &
  LinkOptions & {
    type?: string;
    underline?: boolean;
  };

export function mountAnchor(host: HTMLElement, options: AnchorOptions = {}) {
  return mountContainer(host, options, 'a', 'kit95-anchor', (root, next) => {
    linkAttributes(root, next);
    attribute(root, 'type', next.type);
    attribute(
      root,
      'data-underline',
      next.underline === false ? false : undefined
    );
    setChildren(root, next.children);
  });
}
