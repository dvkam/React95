import { mountContainer, setChildren } from '../common/native';
import { setSize, type SizedOptions } from '../common/nativeLayout';

export type HandleOptions = SizedOptions;

export function mountHandle(host: HTMLElement, options: HandleOptions = {}) {
  return mountContainer(host, options, 'div', 'kit95-handle', (root, next) => {
    setSize(root, '--kit95-handle-size', next);
    setChildren(root, next.children);
  });
}
