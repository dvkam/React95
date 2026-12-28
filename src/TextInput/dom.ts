import type { MountedControl } from '../common/adapters/control';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import { claimControl, nativeDefaults } from '../common/hydration';
import {
  activeControls,
  attribute,
  clearHandlers,
  frame
} from '../common/native';
import {
  fieldAttributes,
  matchesField,
  type FieldOptions
} from '../common/nativeField';

export type TextInputOptions = FieldOptions & {
  as?: 'input' | 'textarea';
  accept?: string;
  autoCapitalize?: string;
  capture?: boolean | 'user' | 'environment';
  cols?: number;
  defaultValue?: string | number;
  enterKeyHint?: string;
  fullWidth?: boolean;
  inputMode?: string;
  list?: string;
  max?: string | number;
  maxLength?: number;
  min?: string | number;
  minLength?: number;
  multiline?: boolean;
  multiple?: boolean;
  pattern?: string;
  placeholder?: string;
  ref?: ElementRef<HTMLInputElement | HTMLTextAreaElement>;
  rows?: number;
  shadow?: boolean;
  size?: number;
  spellCheck?: boolean;
  step?: string | number;
  type?: string;
  value?: string | number;
  wrap?: string;
  onInput?: (value: string, event: Event) => void;
  onChange?: (value: string, event: Event) => void;
};

export function mountTextInput(
  host: HTMLElement,
  options: TextInputOptions = {}
): MountedControl<TextInputOptions> {
  const doc = host.ownerDocument;
  const bindRef = createRefBinding<HTMLInputElement | HTMLTextAreaElement>();
  const requestedTag =
    options.as ??
    (options.multiline === undefined
      ? undefined
      : options.multiline
        ? 'textarea'
        : 'input');
  const claimed = claimControl(
    host,
    options,
    'div',
    'kit95-text-input',
    candidate => {
      const child = candidate.firstElementChild;
      return (
        candidate.childElementCount === 1 &&
        (child?.localName === 'input' || child?.localName === 'textarea') &&
        (!requestedTag || child.localName === requestedTag) &&
        child.classList.contains('kit95-text-input__field') &&
        (options.type === undefined ||
          (child.localName === 'input' &&
            (child.getAttribute('type') ?? 'text') === options.type)) &&
        matchesField(child, options)
      );
    }
  );
  const root = claimed?.root ?? doc.createElement('div');
  activeControls.add(root);
  const existing = claimed?.root.querySelector<
    HTMLInputElement | HTMLTextAreaElement
  >('.kit95-text-input__field');
  if (existing) {
    claimed?.track(existing);
    // A partial number and a controlled empty field both read as ''.
    // Clear the invalid draft at hydration so it cannot block submission.
    if (options.value !== undefined && existing.validity.badInput)
      existing.value = String(options.value);
  }
  const fallback = existing?.defaultValue ?? '';
  const defaults = claimed &&
    existing && { ...claimed.appearance, ...nativeDefaults(existing) };
  const multilineByDefault = existing?.localName === 'textarea';
  let field = createField(
    requestedTag ?? (multilineByDefault ? 'textarea' : 'input'),
    existing
  );
  let current = options;
  let destroyed = false;

  function createField(
    tag: 'input' | 'textarea',
    server?: HTMLInputElement | HTMLTextAreaElement | null
  ) {
    const input = server ?? doc.createElement(tag);
    if (!server) input.className = 'kit95-text-input__field';
    input.oninput = event => {
      if (!input.matches(':disabled') && !input.readOnly)
        current.onInput?.(input.value, event);
    };
    input.onchange = event => {
      if (input.matches(':disabled') || input.readOnly) return;
      current.onChange?.(input.value, event);
      if (
        !destroyed &&
        input === field &&
        input.type !== 'file' &&
        current.value !== undefined &&
        String(current.value) !== input.value
      ) {
        input.value = String(current.value);
      }
    };
    return input;
  }

  function detach() {
    clearHandlers(field);
    field.oninput = field.onchange = null;
  }

  function update(snapshot: TextInputOptions) {
    if (destroyed) return;
    const next = defaults ? { ...defaults, ...snapshot } : snapshot;
    const tag =
      next.as ??
      ((next.multiline ?? multilineByDefault) ? 'textarea' : 'input');
    const multiline = tag === 'textarea';
    const variant = next.variant ?? 'default';
    frame(
      root,
      variant === 'flat'
        ? 'kit95-text-input'
        : 'kit95-text-input kit95-scrollview',
      next
    );
    root.toggleAttribute('data-disabled', Boolean(next.disabled));
    root.toggleAttribute('data-full-width', Boolean(next.fullWidth));
    attribute(root, 'data-shadow', next.shadow === false ? false : undefined);
    attribute(root, 'data-variant', variant);
    attribute(root, 'data-testid', 'variant-' + variant);

    const previous = field;
    const draft = field.value;
    const replace = field.localName !== tag;
    const focused = replace && field.matches(':focus');
    if (replace) {
      detach();
      field = createField(tag);
    }
    fieldAttributes(field, next);
    field.toggleAttribute('data-multiline', multiline);
    attribute(field, 'type', multiline ? undefined : (next.type ?? 'text'));
    attribute(field, 'rows', multiline ? next.rows : undefined);
    attribute(field, 'cols', multiline ? next.cols : undefined);
    attribute(field, 'placeholder', next.placeholder);
    attribute(field, 'autocapitalize', next.autoCapitalize);
    attribute(field, 'enterkeyhint', next.enterKeyHint);
    attribute(field, 'spellcheck', next.spellCheck);
    attribute(field, 'inputmode', next.inputMode);
    attribute(field, 'maxlength', next.maxLength);
    attribute(field, 'minlength', next.minLength);
    if (multiline) {
      attribute(field, 'wrap', next.wrap);
    } else {
      attribute(field, 'accept', next.accept);
      attribute(
        field,
        'capture',
        next.capture === true ? '' : next.capture || undefined
      );
      attribute(field, 'list', next.list);
      attribute(field, 'min', next.min);
      attribute(field, 'max', next.max);
      field.toggleAttribute('multiple', Boolean(next.multiple));
      attribute(field, 'pattern', next.pattern);
      attribute(field, 'size', next.size);
      attribute(field, 'step', next.step);
    }

    const initial = String(next.value ?? next.defaultValue ?? fallback);
    if (field.defaultValue !== initial) field.defaultValue = initial;
    const value =
      next.value !== undefined ? initial : replace ? draft : undefined;
    if (value !== undefined && field.value !== value && field.type !== 'file')
      field.value = value;
    current = next;
    if (!field.parentNode) root.replaceChildren(field);
    if (!root.parentNode) host.append(root);
    const rendered = field;
    bindRef(next.ref, rendered);
    if (focused && field === rendered && root.parentNode) {
      if (previous.selectionStart !== null && field.selectionStart !== null) {
        field.setSelectionRange(
          previous.selectionStart,
          previous.selectionEnd,
          previous.selectionDirection ?? undefined
        );
      }
      field.focus({ preventScroll: true });
    }
  }

  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      detach();
      bindRef();
      activeControls.delete(root);
      if (claimed && existing) {
        const draft = field.value;
        const focused = field.matches(':focus');
        claimed.release(root);
        if (existing.type !== 'file' && existing.value !== draft)
          existing.value = draft;
        if (focused && field !== existing) {
          if (field.selectionStart !== null && existing.selectionStart !== null)
            existing.setSelectionRange(
              field.selectionStart,
              field.selectionEnd,
              field.selectionDirection ?? undefined
            );
          existing.focus({ preventScroll: true });
        }
      } else root.remove();
    }
  };
}
