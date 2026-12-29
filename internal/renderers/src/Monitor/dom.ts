import { createControlElements } from '../common/controlElements';
import {
  mountContainer,
  setChildren,
  setStyle,
  type ContainerOptions,
  type NativeStyle
} from '../common/native';

export type MonitorOptions = ContainerOptions & {
  backgroundStyles?: NativeStyle;
};

export function mountMonitor(host: HTMLElement, options: MonitorOptions = {}) {
  const { el } = createControlElements(host.ownerDocument);
  const inner = el('div', 'kit95-monitor-inner');
  const body = el('div', 'kit95-monitor-body');
  const screen = el('div', 'kit95-monitor-screen kit95-scrollview');
  screen.dataset['shadow'] = 'false';
  screen.dataset['testid'] = 'background';
  body.append(screen);
  inner.append(body, el('div', 'kit95-monitor-stand'));
  return mountContainer(host, options, 'div', 'kit95-monitor', (root, next) => {
    setStyle(screen, next.backgroundStyles);
    setChildren(screen, next.children);
    setChildren(root, inner);
  });
}
