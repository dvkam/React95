import { createControlElements } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import {
  attribute,
  clearHandlers,
  frame,
  nativeAttributes
} from '../common/native';
import {
  observeReset,
  updateField,
  type PickerFieldOptions
} from '../common/pickerFields';

export type ColorInputOptions = PickerFieldOptions & {
  value?: string;
  defaultValue?: string;
  readOnly?: boolean;
  list?: string;
  autoComplete?: string;
  required?: boolean;
  ref?: ElementRef<HTMLInputElement>;
  onInput?: (value: string, event: Event) => void;
  onChange?: (value: string, event: Event) => void;
};

export function mountColorInput(
  host: HTMLElement,
  options: ColorInputOptions = {}
) {
  const { el } = createControlElements(host.ownerDocument);
  const bind = createRefBinding<HTMLInputElement>();
  const root = el('div', 'kit95-button kit95-color-input');
  root.dataset['size'] = 'md';
  const input = el('input');
  input.type = 'color';
  const preview = el('div', 'kit95-color-input__preview');
  preview.role = 'presentation';
  const separator = el('div', 'kit95-separator');
  separator.setAttribute('aria-hidden', 'true');
  separator.dataset['orientation'] = 'vertical';
  separator.style.setProperty('--kit95-separator-size', '21px');
  const chevron = el('span', 'kit95-color-input__chevron');
  root.append(input, preview, chevron);
  host.append(root);
  let current = options;
  let destroyed = false;
  const initial = () => current.value ?? current.defaultValue ?? '#008080';
  input.value = initial();
  let accepted = input.value;

  function paint() {
    if (current.value !== undefined) input.value = current.value;
    accepted = input.value;
    preview.style.backgroundColor = accepted;
  }
  const reset = observeReset(input, () => {
    accepted = initial();
    preview.style.backgroundColor = accepted;
  });

  function update(next: ColorInputOptions) {
    if (destroyed) return;
    reset.flush();
    current = next;
    nativeAttributes(input, next);
    frame(input, 'kit95-color-input__input', next);
    updateField(root, input, next);
    input.defaultValue = initial();
    input.readOnly = next.readOnly ?? input.disabled;
    input.required = Boolean(next.required);
    attribute(input, 'autocomplete', next.autoComplete);
    attribute(input, 'list', next.list);
    attribute(root, 'aria-disabled', next.disabled || undefined);
    if (next.variant === 'flat') separator.remove();
    else if (!separator.parentNode) root.insertBefore(separator, chevron);
    paint();
    bind(next.ref, input);
  }

  function allowEdit() {
    reset.flush();
    if (!input.matches(':disabled') && !input.readOnly) return true;
    input.value = accepted;
    paint();
    return false;
  }

  input.oninput = event => {
    if (!allowEdit()) return;
    preview.style.backgroundColor = input.value;
    current.onInput?.(input.value, event);
  };
  input.onchange = event => {
    if (!allowEdit()) return;
    current.onChange?.(input.value, event);
    if (!destroyed) paint();
  };
  update(options);

  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      reset.destroy();
      clearHandlers(input);
      input.oninput = input.onchange = null;
      bind();
      root.remove();
    }
  };
}
