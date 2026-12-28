import {
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type ScrollViewOptions = ContainerOptions & { shadow?: boolean };

export function mountScrollView(
  host: HTMLElement,
  options: ScrollViewOptions = {}
) {
  const content = host.ownerDocument.createElement('div');
  content.className = 'kit95-scrollview-content';
  return mountContainer(
    host,
    options,
    'div',
    'kit95-scrollview',
    (root, next) => {
      attribute(root, 'data-shadow', next.shadow === false ? false : undefined);
      setChildren(content, next.children);
      setChildren(root, content);
    }
  );
}
