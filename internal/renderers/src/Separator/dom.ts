import { attribute, mountContainer, setChildren } from '../common/native';
import { setSize, type SizedOptions } from '../common/nativeLayout';

export type SeparatorOptions = SizedOptions & {
  orientation?: 'vertical' | 'horizontal';
};

export function mountSeparator(
  host: HTMLElement,
  options: SeparatorOptions = {}
) {
  return mountContainer(
    host,
    options,
    'div',
    'kit95-separator',
    (root, next) => {
      attribute(root, 'data-orientation', next.orientation);
      setSize(root, '--kit95-separator-size', next);
      setChildren(root, next.children);
    }
  );
}
