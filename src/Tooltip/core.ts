import { bindTooltip } from './binding';
import type { TooltipOptions } from './placement';

export * from './placement';

export function createTooltipController(
  wrapper: HTMLElement,
  tip: HTMLElement,
  options: TooltipOptions = {}
) {
  const controller = bindTooltip(wrapper, tip, options);
  const enter = (event: MouseEvent) => controller.update('hover', true, event);
  const leave = (event: MouseEvent) => controller.update('hover', false, event);
  const focus = (event: FocusEvent) => {
    if (!(
      event.relatedTarget instanceof Node &&
      wrapper.contains(event.relatedTarget)
    ))
      controller.update('focus', true, event);
  };
  const blur = (event: FocusEvent) => {
    if (!(
      event.relatedTarget instanceof Node &&
      wrapper.contains(event.relatedTarget)
    ))
      controller.update('focus', false, event);
  };
  if (!options.disableMouseListener) {
    wrapper.addEventListener('mouseenter', enter);
    wrapper.addEventListener('mouseleave', leave);
  }
  if (!options.disableFocusListener) {
    wrapper.addEventListener('focusin', focus);
    wrapper.addEventListener('focusout', blur);
  }
  return {
    destroy() {
      wrapper.removeEventListener('mouseenter', enter);
      wrapper.removeEventListener('mouseleave', leave);
      wrapper.removeEventListener('focusin', focus);
      wrapper.removeEventListener('focusout', blur);
      controller.destroy();
    }
  };
}
