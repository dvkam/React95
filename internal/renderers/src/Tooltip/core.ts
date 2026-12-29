import { bindTooltip } from './binding';
import type { TooltipOptions } from './placement';

export * from './placement';

export type TooltipTriggerCallbacks = {
  onMouseEnter?: (event: MouseEvent) => void;
  onMouseLeave?: (event: MouseEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onBlur?: (event: FocusEvent) => void;
};

export function createTooltipController(
  wrapper: HTMLElement,
  tip: HTMLElement,
  options: TooltipOptions & TooltipTriggerCallbacks = {}
) {
  const controller = bindTooltip(wrapper, tip, options);
  let destroyed = false;
  function hover(event: MouseEvent) {
    const active = event.type === 'mouseenter';
    (active ? options.onMouseEnter : options.onMouseLeave)?.(event);
    if (!destroyed) controller.update('hover', active, event);
  }
  function focus(event: FocusEvent) {
    if (
      event.relatedTarget instanceof Node &&
      wrapper.contains(event.relatedTarget)
    )
      return;
    const active = event.type === 'focusin';
    (active ? options.onFocus : options.onBlur)?.(event);
    if (!destroyed) controller.update('focus', active, event);
  }
  if (!options.disableMouseListener) {
    wrapper.addEventListener('mouseenter', hover);
    wrapper.addEventListener('mouseleave', hover);
  }
  if (!options.disableFocusListener) {
    wrapper.addEventListener('focusin', focus);
    wrapper.addEventListener('focusout', focus);
  }
  return {
    position: controller.position,
    destroy() {
      destroyed = true;
      wrapper.removeEventListener('mouseenter', hover);
      wrapper.removeEventListener('mouseleave', hover);
      wrapper.removeEventListener('focusin', focus);
      wrapper.removeEventListener('focusout', focus);
      controller.destroy();
    }
  };
}
