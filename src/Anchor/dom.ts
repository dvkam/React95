import {
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type AnchorOptions = ContainerOptions & {
  href?: string;
  target?: string;
  rel?: string;
  download?: boolean | string;
  underline?: boolean;
};

export function mountAnchor(host: HTMLElement, options: AnchorOptions = {}) {
  return mountContainer(host, options, 'a', 'kit95-anchor', (root, next) => {
    attribute(root, 'href', next.href);
    attribute(root, 'target', next.target);
    attribute(root, 'rel', next.rel);
    attribute(
      root,
      'download',
      next.download === true
        ? ''
        : next.download === false
          ? undefined
          : next.download
    );
    attribute(
      root,
      'data-underline',
      next.underline === false ? false : undefined
    );
    setChildren(root, next.children);
  });
}
