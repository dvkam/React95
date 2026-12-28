import { createControlElements, setText } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import { generatedId } from '../common/generatedId';
import {
  clearHandlers,
  frame,
  nativeAttributes,
  type NativeOptions
} from '../common/native';
import {
  createTooltipController,
  type TooltipOptions as ControllerOptions,
  type TooltipTriggerCallbacks
} from './core';

export type TooltipOptions = ControllerOptions &
  TooltipTriggerCallbacks &
  Omit<NativeOptions, 'hidden'> & {
    trigger: string | HTMLElement;
    text: string;
    as?: keyof HTMLElementTagNameMap;
    ref?: ElementRef<HTMLElement>;
  };

export function mountTooltip(host: HTMLElement, options: TooltipOptions) {
  const { el } = createControlElements(host.ownerDocument);
  const wrapper = el('div', 'kit95-tooltip-trigger');
  let tip = el(options.as ?? 'span');
  const bind = createRefBinding<HTMLElement>();
  const generated = generatedId('tooltip');
  tip.hidden = true;
  wrapper.append(tip);
  const label = el('span');
  let current = options;
  let controller: ReturnType<typeof createTooltipController> | undefined;
  let destroyed = false;
  let restore: (() => void) | undefined;

  function update(next: TooltipOptions) {
    if (destroyed) return;
    const tag = next.as ?? 'span';
    const replace =
      !controller ||
      (current.trigger !== next.trigger &&
        (typeof current.trigger !== 'string' ||
          typeof next.trigger !== 'string'));
    if (
      replace ||
      tip.localName !== tag ||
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
    if (tip.localName !== tag) {
      const previous = tip;
      clearHandlers(previous);
      tip = el(tag);
      tip.hidden = true;
      previous.replaceWith(tip);
    }
    current = next;
    const { onFocus: _focus, onBlur: _blur, ...attrs } = next;
    nativeAttributes(tip, { ...attrs, hidden: tip.hasAttribute('hidden') });
    tip.id = next.id || generated;
    tip.role = 'tooltip';
    frame(tip, 'kit95-tooltip', next);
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
      onMouseEnter: event => current.onMouseEnter?.(event),
      onMouseLeave: event => current.onMouseLeave?.(event),
      onFocus: event => current.onFocus?.(event),
      onBlur: event => current.onBlur?.(event),
      onOpen: event => current.onOpen?.(event),
      onClose: event => current.onClose?.(event)
    });
    controller.position();
    bind(next.ref, tip);
  }
  host.append(wrapper);
  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      controller?.destroy();
      clearHandlers(tip);
      bind();
      restore?.();
      wrapper.remove();
    }
  };
}
