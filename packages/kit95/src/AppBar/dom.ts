import {
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type AppBarOptions = ContainerOptions & {
  fixed?: boolean;
  position?: 'absolute' | 'fixed' | 'relative' | 'static' | 'sticky';
};

export function mountAppBar(host: HTMLElement, options: AppBarOptions = {}) {
  return mountContainer(
    host,
    options,
    'header',
    'kit95-app-bar',
    (root, next) => {
      attribute(
        root,
        'data-position',
        next.fixed === false ? 'absolute' : (next.position ?? 'fixed')
      );
      setChildren(root, next.children);
    }
  );
}
