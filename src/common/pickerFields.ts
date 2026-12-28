import { claimControl, type HydrateOptions } from './hydration';
import { attribute, type NativeOptions } from './native';
import { matchesField } from './nativeField';

export type PickerFieldOptions = NativeOptions & {
  name?: string;
  form?: string;
  disabled?: boolean;
  variant?: 'default' | 'flat';
};

// The surrounding frame and the native form field have separate identities.
export function claimPicker<
  K extends keyof HTMLElementTagNameMap,
  T extends HTMLInputElement | HTMLSelectElement
>(
  host: HTMLElement,
  options: PickerFieldOptions & HydrateOptions,
  tag: K,
  base: string,
  find: (root: HTMLElementTagNameMap[K]) => T | null,
  allowFrameId = false
) {
  const match: { field: T | null } = { field: null };
  const control = claimControl(host, options, tag, base, root => {
    const field = find(root);
    if (
      !field ||
      !matchesField(field, options, allowFrameId && !field.id ? root : field)
    )
      return false;
    match.field = field;
    return true;
  });
  const { field } = match;
  if (!control || !field) return;
  control.track(field);
  // Release restores the browser preview together with the original field.
  field.removeAttribute('data-kit95-native-preview');
  return { ...control, field };
}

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
