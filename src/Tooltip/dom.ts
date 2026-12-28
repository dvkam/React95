import { createControlElements, setText } from '../common/controlElements';
import { mergeClassName } from '../common/layout';
import {
  createTooltipController,
  type TooltipOptions as ControllerOptions
} from './core';

export type TooltipOptions = ControllerOptions & {
  trigger: string | HTMLElement;
  text: string;
  id?: string;
  className?: string;
};

let nextId = 0;

export function mountTooltip(host: HTMLElement, options: TooltipOptions) {
  const { el } = createControlElements(host.ownerDocument);
  const wrapper = el('div', 'kit95-tooltip-trigger');
  const tip = el('span');
  const generated = 'kit95-tooltip-' + ++nextId;
  tip.role = 'tooltip';
  tip.hidden = true;
  wrapper.append(tip);
  const label = el('span');
  let current = options;
  let controller: ReturnType<typeof createTooltipController> | undefined;
  let destroyed = false;
  let restore: (() => void) | undefined;

  function update(next: TooltipOptions) {
    if (destroyed) return;
    const replace =
      !controller ||
      (current.trigger !== next.trigger &&
        (typeof current.trigger !== 'string' ||
          typeof next.trigger !== 'string'));
    if (
      replace ||
      current.id !== next.id ||
      current.position !== next.position ||
      current.disableFocusListener !== next.disableFocusListener ||
      current.disableMouseListener !== next.disableMouseListener ||
      current.enterDelay !== next.enterDelay ||
      current.leaveDelay !== next.leaveDelay
    ) {
      controller?.destroy();
      controller = undefined;
    }
    current = next;
    tip.id = next.id || generated;
    tip.className = mergeClassName('kit95-tooltip', next.className);
    setText(tip, next.text);
    const { trigger } = next;
    if (replace) {
      restore?.();
      const node = typeof trigger === 'string' ? label : trigger;
      const marker = host.ownerDocument.createComment('kit95-tooltip');
      if (node.parentNode) node.replaceWith(marker);
      wrapper.append(node);
      restore = () => {
        if (node.parentNode === wrapper) {
          node.remove();
          marker.replaceWith(node);
        } else marker.remove();
      };
    }
    if (typeof trigger === 'string') setText(label, trigger);
    controller ??= createTooltipController(wrapper, tip, {
      ...next,
      onOpen: event => current.onOpen?.(event),
      onClose: event => current.onClose?.(event)
    });
  }
  host.append(wrapper);
  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      controller?.destroy();
      restore?.();
      wrapper.remove();
    }
  };
}
