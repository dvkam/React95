import type { MountedControl } from '../common/adapters/control';
import {
  attribute,
  createRefBinding,
  frame,
  type ElementRef,
  type NativeStyle
} from '../common/elementProps';
import {
  bindNumberInput,
  resolveFiniteNumber,
  resolveStep,
  resolveVariant,
  formatSize
} from './binding';
import type { NumberInputStateOptions } from './core';
import {
  NUMBER_INPUT_CLASS_NAMES as classes,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  numberInputStepKey,
  formatNumberInputValue,
  parseNumberInputValue,
  setNumberInputDefault
} from './step';

export type NumberInputOptions = Omit<NumberInputStateOptions, 'stepBase'> & {
  readonly as?: keyof HTMLElementTagNameMap;
  readonly className?: string;
  readonly style?: NativeStyle;
  readonly ref?: ElementRef<HTMLInputElement>;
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

export function mountNumberInput(
  host: HTMLElement,
  options: NumberInputOptions = {}
): MountedControl<NumberInputOptions> {
  const el = host.ownerDocument.createElement.bind(host.ownerDocument);
  const bind = createRefBinding<HTMLInputElement>();
  let root = el(options.as ?? 'div');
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
  let moving = false;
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
    if (destroyed || moving || current.readOnly || current.disabled) return;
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

    const styled = next.styled ?? true;
    const tag = next.as ?? 'div';
    if (root.localName !== tag) {
      const replacement = el(tag);
      const focused = root.querySelector<HTMLElement>(':focus');
      // Removing a focused input in Chromium fires blur and would commit the draft.
      moving = true;
      root.before(replacement);
      if (typeof replacement.moveBefore === 'function') {
        replacement.moveBefore(field, null);
        replacement.moveBefore(buttons, null);
      } else replacement.append(field, buttons);
      root.remove();
      root = replacement;
      moving = false;
      if (focused && !focused.matches(':focus'))
        focused.focus({ preventScroll: true });
    }
    frame(root, styled ? classes.root : '', next);
    root.dataset['variant'] = resolveVariant(next.variant);
    if (next.width !== undefined) root.style.width = formatSize(next.width);
    attribute(root, 'dir', next.dir);
    field.className = styled ? classes.field : '';
    input.className = styled ? classes.input : '';
    buttons.className = styled ? classes.buttons : '';
    up.button.className = down.button.className = styled ? classes.button : '';
    up.icon.className = styled ? classes.icon + ' ' + classes.iconUp : '';
    down.icon.className = styled ? classes.icon + ' ' + classes.iconDown : '';
    up.icon.textContent = styled ? '' : '▲';
    down.icon.textContent = styled ? '' : '▼';
    up.button.setAttribute(
      'aria-label',
      next.incrementLabel ?? NUMBER_INPUT_DEFAULT_INCREMENT_LABEL
    );
    down.button.setAttribute(
      'aria-label',
      next.decrementLabel ?? NUMBER_INPUT_DEFAULT_DECREMENT_LABEL
    );
    attribute(input, 'id', next.id);
    attribute(input, 'name', next.name);
    attribute(input, 'aria-label', next.ariaLabel);
    attribute(input, 'aria-labelledby', next.ariaLabelledBy);
    attribute(input, 'aria-describedby', next.ariaDescribedBy);
    attribute(input, 'placeholder', next.placeholder);
    attribute(input, 'min', resolveFiniteNumber(next.min));
    attribute(input, 'max', resolveFiniteNumber(next.max));
    attribute(input, 'step', resolveStep(next.step));
    input.required = Boolean(next.required);
    input.readOnly = Boolean(next.readOnly);
    input.disabled = Boolean(next.disabled);

    // Native reset and immediate FormData reads use the value attribute.
    // Avoid assigning the live value on unrelated renders or a draft echo.
    const resetValue = next.value ?? next.defaultValue;
    if (initial) input.defaultValue = formatNumberInputValue(resetValue);
    else setNumberInputDefault(input, resetValue);
    if (
      next.value !== undefined &&
      (changed || next.disabled || next.readOnly) &&
      (input.validity.badInput || !Object.is(input.valueAsNumber, next.value))
    ) {
      input.value = formatNumberInputValue(next.value);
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
    bind(next.ref, input);
  }

  input.addEventListener('keydown', keydown);
  input.addEventListener('input', edit);
  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      bind();
      controller?.destroy();
      controller = undefined;
      input.removeEventListener('keydown', keydown);
      input.removeEventListener('input', edit);
      root.remove();
    }
  };
}
