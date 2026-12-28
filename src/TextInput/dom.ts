import type { MountedControl } from '../common/adapters/control';
import { attribute, clearHandlers, frame } from '../common/native';
import { fieldAttributes, type FieldOptions } from '../common/nativeField';

export type TextInputOptions = FieldOptions & {
  as?: 'input' | 'textarea';
  autoComplete?: string;
  cols?: number;
  defaultValue?: string | number;
  fullWidth?: boolean;
  inputMode?: string;
  maxLength?: number;
  minLength?: number;
  multiline?: boolean;
  pattern?: string;
  placeholder?: string;
  rows?: number;
  shadow?: boolean;
  type?: string;
  value?: string | number;
  onInput?: (value: string, event: Event) => void;
  onChange?: (value: string, event: Event) => void;
};

export function mountTextInput(
  host: HTMLElement,
  options: TextInputOptions = {}
): MountedControl<TextInputOptions> {
  const doc = host.ownerDocument;
  const root = doc.createElement('div');
  let field = createField(
    options.as ?? (options.multiline ? 'textarea' : 'input')
  );
  let current = options;
  let destroyed = false;

  function createField(tag: 'input' | 'textarea') {
    const input = doc.createElement(tag);
    input.className = 'kit95-text-input__field';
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

  function update(next: TextInputOptions) {
    if (destroyed) return;
    const tag = next.as ?? (next.multiline ? 'textarea' : 'input');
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

    const draft = field.value;
    const focused = doc.activeElement === field;
    const replace = field.localName !== tag;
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
    attribute(field, 'autocomplete', next.autoComplete);
    attribute(field, 'inputmode', next.inputMode);
    attribute(field, 'maxlength', next.maxLength);
    attribute(field, 'minlength', next.minLength);
    attribute(field, 'pattern', next.pattern);

    const initial = String(next.value ?? next.defaultValue ?? '');
    if (field.defaultValue !== initial) field.defaultValue = initial;
    const value =
      next.value !== undefined ? initial : replace ? draft : undefined;
    if (value !== undefined && field.value !== value && field.type !== 'file')
      field.value = value;
    current = next;
    if (!field.parentNode) root.replaceChildren(field);
    if (replace && focused) field.focus();
  }

  update(options);
  host.append(root);
  return {
    update,
    destroy() {
      destroyed = true;
      detach();
      root.remove();
    }
  };
}
