import type { MountedControl } from '../common/adapters/control';
import { createControlElements } from '../common/controlElements';
import { getSize } from '../common/utils';
import { bindNumberInput } from './binding';
import {
  NUMBER_INPUT_CLASS_NAMES as classes,
  createNumberInputState,
  formatNumberInputValue,
  parseNumberInputValue,
  type NumberInputStateOptions
} from './core';
import { setNumberInputDefault } from './resetRead';
import { numberInputStepKey } from './step';

export type NumberInputOptions = Omit<NumberInputStateOptions, 'stepBase'> & {
  readonly defaultValue?: number | undefined;
  readonly form?: string | undefined;
  readonly required?: boolean | undefined;
  readonly placeholder?: string | undefined;
  readonly styled?: boolean | undefined;
  readonly width?: number | string | undefined;
  readonly dir?: 'ltr' | 'rtl' | 'auto' | undefined;
  /** Reports edits, including steps. Clearing the field reports NaN. */
  readonly onInput?: ((value: number, event: Event) => void) | undefined;
  /** Commits on step or when focus leaves the control. */
  readonly onChange?: ((value: number, event?: Event) => void) | undefined;
};

function attribute(node: HTMLElement, name: string, value?: string | number) {
  if (value === undefined) node.removeAttribute(name);
  else if (node.getAttribute(name) !== String(value)) {
    node.setAttribute(name, String(value));
  }
}

export function mountNumberInput(
  host: HTMLElement,
  options: NumberInputOptions = {}
): MountedControl<NumberInputOptions> {
  const { el } = createControlElements(host.ownerDocument);
  const root = el('div');
  const field = el('div');
  const input = el('input');
  input.type = 'number';
  field.append(input);
  const buttons = el('div');
  function spinner(action: 'increment' | 'decrement') {
    const button = el('button');
    button.type = 'button';
    button.dataset['numberInputAction'] = action;
    const icon = el('span');
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon);
    buttons.append(button);
    return { button, icon };
  }
  const up = spinner('increment');
  const down = spinner('decrement');
  root.append(field, buttons);
  host.append(root);

  let current = options;
  let controller: ReturnType<typeof bindNumberInput> | undefined;
  let form: HTMLFormElement | null = null;
  let destroyed = false;
  let steppingKey: KeyboardEvent | undefined;

  function sync() {
    root.toggleAttribute('data-disabled', input.disabled);
    root.toggleAttribute('data-readonly', input.readOnly);
    up.button.disabled = down.button.disabled =
      input.disabled ||
      input.readOnly ||
      input.step.trim().toLowerCase() === 'any';
  }

  function commit(value: number, event?: Event) {
    if (destroyed || current.readOnly || current.disabled) return;
    if (!input.validity.badInput)
      current.onChange?.(value, event ?? steppingKey);
    // A controlled parent can accept, transform or decline the edit.
    if (
      current.value !== undefined &&
      (input.validity.badInput ||
        input.value !== formatNumberInputValue(current.value))
    ) {
      controller?.setValue(current.value);
    }
  }

  function edit(event: Event) {
    if (input.readOnly || input.matches(':disabled') || input.validity.badInput)
      return;
    current.onInput?.(parseNumberInputValue(input.value), event);
  }

  function keydown(event: KeyboardEvent) {
    if (event.isComposing || input.readOnly || input.matches(':disabled'))
      return;
    const direction = numberInputStepKey(event, current.step ?? 1, true);
    if (!direction) return;
    steppingKey = event;
    try {
      if (direction === 'up') controller?.stepUp();
      else controller?.stepDown();
    } finally {
      steppingKey = undefined;
    }
  }

  function update(next: NumberInputOptions) {
    if (destroyed) return;
    const initial = !controller;
    const changed = !Object.is(current.value, next.value);
    current = next;
    attribute(input, 'form', next.form);
    if (input.form !== form) {
      controller?.destroy();
      controller = undefined;
      form = input.form;
    }

    const state = createNumberInputState(next);
    const styled = next.styled ?? true;
    root.className = styled ? classes.root : '';
    root.dataset['variant'] = state.variant;
    root.style.width = next.width !== undefined ? getSize(next.width) : '';
    attribute(root, 'dir', next.dir);
    field.className = styled ? classes.field : '';
    input.className = styled ? classes.input : '';
    buttons.className = styled ? classes.buttons : '';
    up.button.className = down.button.className = styled ? classes.button : '';
    up.icon.className = styled ? classes.icon + ' ' + classes.iconUp : '';
    down.icon.className = styled ? classes.icon + ' ' + classes.iconDown : '';
    up.icon.textContent = styled ? '' : '▲';
    down.icon.textContent = styled ? '' : '▼';
    up.button.setAttribute('aria-label', state.incrementLabel);
    down.button.setAttribute('aria-label', state.decrementLabel);
    attribute(input, 'id', state.id);
    attribute(input, 'name', state.name);
    attribute(input, 'aria-label', state.ariaLabel);
    attribute(input, 'aria-labelledby', state.ariaLabelledBy);
    attribute(input, 'aria-describedby', state.ariaDescribedBy);
    attribute(input, 'placeholder', next.placeholder);
    attribute(input, 'min', state.min);
    attribute(input, 'max', state.max);
    attribute(input, 'step', state.step);
    input.required = Boolean(next.required);
    input.readOnly = state.readOnly;
    input.disabled = state.disabled;

    // Native reset and immediate FormData reads use the value attribute.
    // Avoid assigning the live value on unrelated renders or a draft echo.
    const resetValue = next.value ?? next.defaultValue;
    if (initial) input.defaultValue = formatNumberInputValue(resetValue);
    else setNumberInputDefault(input, resetValue);
    if (
      next.value !== undefined &&
      (changed || state.disabled || state.readOnly) &&
      (input.validity.badInput || !Object.is(input.valueAsNumber, next.value))
    ) {
      input.value = state.inputValue;
    }
    if (controller) controller.sync();
    else {
      controller = bindNumberInput(
        input,
        up.button,
        down.button,
        { onChange: commit },
        sync
      );
    }
  }

  update(options);
  input.addEventListener('keydown', keydown);
  input.addEventListener('input', edit);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      controller?.destroy();
      controller = undefined;
      input.removeEventListener('keydown', keydown);
      input.removeEventListener('input', edit);
      root.remove();
    }
  };
}
