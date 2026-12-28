import { mountContainer, setChildren } from '../common/native';
import { setSize, type SizedOptions } from '../common/nativeLayout';

export type HourglassOptions = Omit<SizedOptions, 'children'>;

export function mountHourglass(
  host: HTMLElement,
  options: HourglassOptions = {}
) {
  const glass = host.ownerDocument.createElement('span');
  return mountContainer(
    host,
    options,
    'div',
    'kit95-hourglass',
    (root, next) => {
      setSize(root, '--kit95-hourglass-size', next);
      setChildren(root, glass);
    }
  );
}
