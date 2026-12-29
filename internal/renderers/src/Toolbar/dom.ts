import {
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type ToolbarOptions = ContainerOptions & { noPadding?: boolean };

export function mountToolbar(host: HTMLElement, options: ToolbarOptions = {}) {
  return mountContainer(host, options, 'div', 'kit95-toolbar', (root, next) => {
    root.toggleAttribute('data-no-padding', Boolean(next.noPadding));
    setChildren(root, next.children);
  });
}
