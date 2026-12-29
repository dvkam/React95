import { createControlElements } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import {
  nativeDefaults,
  frameDefaults,
  type HydrateOptions
} from '../common/hydration';
import {
  activeControls,
  attribute,
  clearHandlers,
  frame,
  nativeAttributes
} from '../common/native';
import { observeColorReset } from '../common/observeReset';
import {
  claimPicker,
  updateField,
  type PickerFieldOptions
} from '../common/pickerFields';

export type ColorInputOptions = HydrateOptions &
  PickerFieldOptions & {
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
  const claimed = claimPicker(
    host,
    options,
    'div',
    'kit95-color-input',
    node => {
      if (
        !node.querySelector(':scope > .kit95-color-input__preview') ||
        !node.querySelector(':scope > .kit95-color-input__chevron')
      )
        return null;
      return node.querySelector<HTMLInputElement>(
        ':scope > input.kit95-color-input__input[type="color"]'
      );
    }
  );
  const root = claimed?.root ?? el('div', 'kit95-button kit95-color-input');
  activeControls.add(root);
  const input = claimed?.field ?? el('input');
  const preview =
    claimed?.root.querySelector<HTMLElement>(
      ':scope > .kit95-color-input__preview'
    ) ?? el('div', 'kit95-color-input__preview');
  const separator =
    claimed?.root.querySelector<HTMLElement>(':scope > .kit95-separator') ??
    el('div', 'kit95-separator');
  const chevron =
    claimed?.root.querySelector<HTMLElement>(
      ':scope > .kit95-color-input__chevron'
    ) ?? el('span', 'kit95-color-input__chevron');
  const defaults = claimed && {
    ...nativeDefaults(input),
    ...frameDefaults(input, 'kit95-color-input__input'),
    variant:
      root.dataset['variant'] === 'flat'
        ? ('flat' as const)
        : ('default' as const),
    defaultValue: input.defaultValue || '#008080'
  };
  if (claimed) {
    claimed.track(preview);
    claimed.track(separator);
  } else {
    root.dataset['size'] = 'md';
    input.type = 'color';
    preview.role = 'presentation';
    root.append(input, preview, chevron);
    host.append(root);
  }
  separator.setAttribute('aria-hidden', 'true');
  separator.dataset['orientation'] = 'vertical';
  separator.style.setProperty('--kit95-separator-size', '21px');
  let current = options;
  let destroyed = false;
  const initial = () => current.value ?? current.defaultValue ?? '#008080';
  if (!claimed) input.value = initial();
  let accepted = input.value;

  function paint() {
    if (current.value !== undefined) input.value = current.value;
    accepted = input.value;
    preview.style.backgroundColor = accepted;
  }
  const reset = observeColorReset(input, color => {
    accepted = color;
    preview.style.backgroundColor = color;
  });

  function update(snapshot: ColorInputOptions) {
    if (destroyed) return;
    const next = defaults ? { ...defaults, ...snapshot } : snapshot;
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
      activeControls.delete(root);
      if (claimed) {
        const color = input.value;
        claimed.release(root);
        if (input.value !== color) input.value = color;
      } else root.remove();
    }
  };
}
