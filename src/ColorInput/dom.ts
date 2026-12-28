import { createControlElements } from '../common/controlElements';
import { mergeClassName } from '../common/layout';
import { updateField, type PickerFieldOptions } from '../common/pickerFields';

export type ColorInputOptions = PickerFieldOptions & {
  value?: string;
  defaultValue?: string;
  onInput?: (value: string, event: Event) => void;
  onChange?: (value: string, event: Event) => void;
};

export function mountColorInput(
  host: HTMLElement,
  options: ColorInputOptions = {}
) {
  const { el } = createControlElements(host.ownerDocument);
  const root = el('div');
  const input = el('input', 'kit95-color-input__input');
  input.type = 'color';
  const preview = el('div', 'kit95-color-input__preview');
  preview.role = 'presentation';
  const separator = el('span', 'kit95-separator');
  separator.setAttribute('aria-hidden', 'true');
  separator.dataset['orientation'] = 'vertical';
  const chevron = el('span', 'kit95-color-input__chevron');
  root.append(input, preview, chevron);
  host.append(root);
  let current = options;
  let destroyed = false;

  function paint() {
    if (current.value !== undefined) input.value = current.value;
    preview.style.backgroundColor = input.value;
  }
  function update(next: ColorInputOptions) {
    if (destroyed) return;
    current = next;
    root.className = mergeClassName('kit95-color-input', next.className);
    updateField(root, input, next);
    input.defaultValue = next.value ?? next.defaultValue ?? '#008080';
    if (next.variant === 'flat') separator.remove();
    else if (!separator.parentNode) root.insertBefore(separator, chevron);
    paint();
  }

  input.value = options.value ?? options.defaultValue ?? '#008080';
  update(options);
  input.oninput = event => {
    if (input.matches(':disabled')) return;
    preview.style.backgroundColor = input.value;
    current.onInput?.(input.value, event);
  };
  input.onchange = event => {
    if (input.matches(':disabled')) return;
    current.onChange?.(input.value, event);
    if (!destroyed) paint();
  };

  const tree = input.getRootNode();
  let timer: ReturnType<typeof setTimeout> | undefined;
  function reset(event: Event) {
    if (event.target !== input.form) return;
    clearTimeout(timer);
    timer = setTimeout(paint, 0);
  }
  tree.addEventListener('reset', reset, true);
  return {
    update,
    destroy() {
      destroyed = true;
      clearTimeout(timer);
      tree.removeEventListener('reset', reset, true);
      input.oninput = input.onchange = null;
      root.remove();
    }
  };
}
