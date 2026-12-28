import { createControlElements } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import {
  asChildren,
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type WindowOptions = ContainerOptions & {
  header?: ContainerOptions['children'];
  active?: boolean;
  resizable?: boolean;
  resizeRef?: ElementRef<HTMLSpanElement>;
  shadow?: boolean;
};
export type WindowHeaderOptions = ContainerOptions & { active?: boolean };
export type WindowContentOptions = ContainerOptions;

export function mountWindow(host: HTMLElement, options: WindowOptions = {}) {
  const { el } = createControlElements(host.ownerDocument);
  const header = el('div', 'kit95-window-header');
  const body = el('div', 'kit95-window-content');
  const handle = el('span', 'kit95-window-resize-handle');
  handle.dataset['testid'] = 'resizeHandle';
  const control = mountContainer(
    host,
    options,
    'div',
    'kit95-window',
    (root, next) => {
      attribute(root, 'data-shadow', next.shadow ?? true);
      const children = [];
      if (next.header === undefined)
        children.push(...asChildren(next.children));
      else {
        attribute(header, 'data-active', next.active ?? true);
        setChildren(header, next.header);
        setChildren(body, next.children);
        children.push(header, body);
      }
      if (next.resizable) children.push(handle);
      setChildren(root, children);
    }
  );

  const bind = createRefBinding<HTMLSpanElement>();
  let revision = 0;
  let destroyed = false;
  function sync(next: WindowOptions) {
    bind(next.resizeRef, next.resizable ? handle : undefined);
  }
  sync(options);
  return {
    update(next: WindowOptions) {
      if (destroyed) return;
      // The window ref can update or close the window before the handle attaches.
      const version = ++revision;
      control.update(next);
      if (version === revision) sync(next);
    },
    destroy() {
      destroyed = true;
      revision++;
      bind();
      control.destroy();
    }
  };
}

export function mountWindowHeader(
  host: HTMLElement,
  options: WindowHeaderOptions = {}
) {
  return mountContainer(
    host,
    options,
    'div',
    'kit95-window-header',
    (root, next) => {
      attribute(root, 'data-active', next.active ?? true);
      setChildren(root, next.children);
    }
  );
}

export function mountWindowContent(
  host: HTMLElement,
  options: WindowContentOptions = {}
) {
  return mountContainer(
    host,
    options,
    'div',
    'kit95-window-content',
    (root, next) => {
      setChildren(root, next.children);
    }
  );
}
