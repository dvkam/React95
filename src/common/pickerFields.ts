import { attribute, type NativeOptions } from './native';

export type PickerFieldOptions = NativeOptions & {
  name?: string;
  form?: string;
  disabled?: boolean;
  variant?: 'default' | 'flat';
};

export function updateField(
  root: HTMLElement,
  input: HTMLInputElement,
  options: PickerFieldOptions
) {
  attribute(root, 'dir', options.dir);
  root.setAttribute('data-variant', options.variant ?? 'default');
  root.toggleAttribute('data-disabled', Boolean(options.disabled));
  input.toggleAttribute('disabled', Boolean(options.disabled));
  attribute(input, 'form', options.form);
  attribute(input, 'name', options.name);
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
