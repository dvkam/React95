import { createControlElements, setText } from '../common/controlElements';
import {
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type ProgressBarOptions = Omit<ContainerOptions, 'children'> & {
  hideValue?: boolean;
  shadow?: boolean;
  value?: number;
  variant?: 'default' | 'tile';
};

export function mountProgressBar(
  host: HTMLElement,
  options: ProgressBarOptions = {}
) {
  const { el } = createControlElements(host.ownerDocument);
  const track = el('span', 'kit95-progress-bar__track');
  track.setAttribute('aria-hidden', 'true');
  const bar = el('span', 'kit95-progress-bar__value');
  track.append(bar);
  return mountContainer(
    host,
    options,
    'div',
    'kit95-progress-bar',
    (root, next) => {
      const { value, variant = 'default' } = next;
      const percent =
        value !== undefined && Number.isFinite(value)
          ? Math.min(100, Math.max(0, value))
          : undefined;
      const label =
        !next.hideValue && variant !== 'tile' && percent !== undefined
          ? `${percent}%`
          : undefined;
      attribute(root, 'role', next.role ?? 'progressbar');
      attribute(root, 'aria-valuenow', next['aria-valuenow'] ?? percent);
      attribute(root, 'data-shadow', next.shadow === false ? false : undefined);
      attribute(root, 'data-variant', variant);
      if (next.style?.['--kit95-progress-value'] === undefined)
        root.style.setProperty('--kit95-progress-value', `${percent ?? 0}%`);
      attribute(bar, 'data-label', label);
      setText(bar, label ?? '');
      setChildren(root, track);
    }
  );
}
