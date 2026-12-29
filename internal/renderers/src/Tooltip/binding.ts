import { isComposing } from '../common/isComposing';
import { getTooltipPlacement, type TooltipOptions } from './placement';

const interactive =
  'a[href],button,input,textarea,select,summary,[tabindex],[contenteditable="true"]';

function describe(wrapper: HTMLElement, tip: HTMLElement, focusable: boolean) {
  const descriptionId = tip.id;
  const savedIndex = wrapper.getAttribute('tabindex');
  const added = new Set<HTMLElement>();
  function remove(element: HTMLElement) {
    const ids = (element.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(id => id && id !== descriptionId);
    if (ids.length) element.setAttribute('aria-describedby', ids.join(' '));
    else element.removeAttribute('aria-describedby');
    added.delete(element);
  }
  function refresh() {
    const children = [
      ...wrapper.querySelectorAll<HTMLElement>(interactive)
    ].filter(el => {
      // The panel that contains the entire trigger can start out hidden.
      const hidden = el.closest('[hidden],[inert]');
      return (
        !tip.contains(el) &&
        (!hidden || hidden === wrapper || !wrapper.contains(hidden)) &&
        !el.matches(':disabled') &&
        el.tabIndex >= 0
      );
    });
    if (focusable && !children.length && savedIndex === null) {
      if (wrapper.tabIndex !== 0) wrapper.setAttribute('tabindex', '0');
    } else if (savedIndex === null) wrapper.removeAttribute('tabindex');
    const targets = new Set(children.length ? children : [wrapper]);
    for (const element of added) if (!targets.has(element)) remove(element);
    for (const element of targets) {
      const current = element.getAttribute('aria-describedby') ?? '';
      if (!current.split(/\s+/).includes(descriptionId)) {
        element.setAttribute(
          'aria-describedby',
          (current + ' ' + descriptionId).trim()
        );
        added.add(element);
      }
    }
  }
  refresh();
  const Observer =
    wrapper.ownerDocument.defaultView?.MutationObserver ?? MutationObserver;
  const observer = new Observer(refresh);
  observer.observe(wrapper, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [
      'disabled',
      'href',
      'inert',
      'hidden',
      'aria-describedby',
      'tabindex'
    ]
  });
  return () => {
    observer.disconnect();
    for (const element of added) remove(element);
    if (savedIndex === null) wrapper.removeAttribute('tabindex');
  };
}

export function bindTooltip<E>(
  wrapper: HTMLElement,
  label: HTMLElement,
  options: TooltipOptions<E>
) {
  if (!label.id) throw new Error('Provide an id for the tooltip');
  const tip = label;
  const doc = tip.ownerDocument;
  const view = doc.defaultView ?? window;
  const stopDescribing = describe(wrapper, tip, !options.disableFocusListener);
  let hover = false;
  let focus = false;
  let timer: number | undefined;
  let open = false;
  let observer: ResizeObserver | undefined;
  let last: E;
  const hidden = tip.hidden;
  tip.hidden = true;

  function position() {
    if (!open) return;
    const { x, y } = getTooltipPlacement(
      wrapper.getBoundingClientRect(),
      tip.getBoundingClientRect(),
      {
        width: doc.documentElement.clientWidth,
        height: doc.documentElement.clientHeight
      },
      options.position
    );
    tip.style.setProperty('--kit95-tooltip-x', x + 'px');
    tip.style.setProperty('--kit95-tooltip-y', y + 'px');
  }
  function hide() {
    view.clearTimeout(timer);
    doc.removeEventListener('keydown', escape);
    view.removeEventListener('resize', position);
    doc.removeEventListener('scroll', position, true);
    observer?.disconnect();
    tip.hidden = true;
    open = false;
  }
  function escape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event))
      return;
    const wasOpen = open;
    hide();
    if (wasOpen) options.onClose?.(last);
  }
  function show(event: E) {
    open = true;
    tip.hidden = false;
    position();
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(position);
      observer.observe(wrapper);
      observer.observe(tip);
    }
    view.addEventListener('resize', position);
    doc.addEventListener('scroll', position, true);
    options.onOpen?.(event);
  }
  function update(source: 'focus' | 'hover', active: boolean, event: E) {
    if (source === 'focus') focus = active;
    else hover = active;
    if (!active && (hover || focus)) return;
    view.clearTimeout(timer);
    if (active) {
      if (open) return;
      last = event;
      // A nested popup can handle Escape before the key reaches the document.
      doc.addEventListener('keydown', escape);
      timer = view.setTimeout(() => show(event), options.enterDelay ?? 1000);
    } else {
      timer = view.setTimeout(() => {
        const wasOpen = open;
        hide();
        if (wasOpen) options.onClose?.(event);
      }, options.leaveDelay ?? 0);
    }
  }
  return {
    update,
    position,
    destroy() {
      hide();
      stopDescribing();
      tip.hidden = hidden;
      tip.style.removeProperty('--kit95-tooltip-x');
      tip.style.removeProperty('--kit95-tooltip-y');
    }
  };
}
