import { createControlElements } from '../common/controlElements';
import { attribute, frame, type NativeOptions } from '../common/native';
import type { PickerFieldOptions } from '../common/pickerFields';
import { getSize } from '../common/utils';
import type { SelectOption } from './core';

type FrameOptions = NativeOptions &
  PickerFieldOptions & {
    shadow?: boolean;
    width?: string | number;
  };

export type SelectFieldOptions<T> = FrameOptions & {
  defaultValue?: T;
  value?: T;
  readOnly?: boolean;
  onChange?: (option: SelectOption<T>, event: Event) => void;
};

export function createSelectFrame(host: HTMLElement, native: boolean) {
  const { el } = createControlElements(host.ownerDocument);
  const root = el('div');
  root.toggleAttribute('data-native', native);
  const arrow = el('div', 'kit95-button kit95-select__button');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.dataset['size'] = 'md';
  arrow.append(el('span', 'kit95-select__icon'));

  function render(options: FrameOptions) {
    frame(root, 'kit95-select', options);
    if (options.width !== undefined) root.style.width = getSize(options.width);
    attribute(root, 'dir', options.dir);
    attribute(root, 'data-variant', options.variant ?? 'default');
    attribute(
      root,
      'data-shadow',
      (options.shadow ?? !native) ? undefined : false
    );
    root.toggleAttribute('data-disabled', Boolean(options.disabled));
    arrow.toggleAttribute('data-disabled', Boolean(options.disabled));
    arrow.dataset['variant'] = options.variant === 'flat' ? 'flat' : 'raised';
  }
  return { root, arrow, render };
}

// A second reset or a user edit can arrive before the first timer runs.
export function observeReset(
  input: HTMLInputElement | HTMLSelectElement,
  restore: () => void
) {
  let pending: Event | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function flush() {
    if (pending?.eventPhase !== Event.NONE) return;
    const event = pending;
    pending = undefined;
    if (!event.defaultPrevented) restore();
  }
  function reset(event: Event) {
    if (input.form !== event.target) return;
    flush();
    pending = event;
    clearTimeout(timer);
    timer = setTimeout(flush, 0);
  }
  const tree = input.getRootNode();
  tree.addEventListener('reset', reset, true);
  return {
    flush,
    destroy() {
      tree.removeEventListener('reset', reset, true);
      clearTimeout(timer);
      pending = undefined;
    }
  };
}
