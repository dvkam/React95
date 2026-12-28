import {
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type FrameOptions = ContainerOptions & {
  shadow?: boolean;
  variant?:
    | 'window'
    | 'button'
    | 'field'
    | 'status'
    | 'outside'
    | 'inside'
    | 'well';
};

export function mountFrame(host: HTMLElement, options: FrameOptions = {}) {
  return mountContainer(host, options, 'div', 'kit95-frame', (root, next) => {
    attribute(root, 'data-shadow', next.shadow ? true : undefined);
    attribute(root, 'data-variant', next.variant ?? 'window');
    setChildren(root, next.children);
  });
}
