import type { MountedControl } from '../common/adapters/control';
import {
  activeControls,
  attribute,
  createRefBinding,
  rememberAttributes,
  frame,
  type ElementRef,
  type NativeStyle
} from '../common/elementProps';
import { bindNativeNumberInput, bindNumberInput, formatSize } from './binding';
import type { NumberInputStateOptions } from './core';
import {
  NUMBER_INPUT_CLASS_NAMES as classes,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  numberInputStepKey,
  formatNumberInputValue,
  parseNumberInputValue,
  resolveFiniteNumber,
  resolveStep,
  resolveVariant,
  setNumberInputDefault
} from './step';

export type NumberInputOptions = Omit<NumberInputStateOptions, 'stepBase'> & {
  readonly hydrate?: boolean;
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

function existing(host: HTMLElement, options: NumberInputOptions) {
  if (!options.hydrate) return;
  for (const root of host.querySelectorAll<HTMLElement>(
    ':scope > ' + (options.as ?? 'div') + '.' + classes.root
  )) {
    if (activeControls.has(root)) continue;
    const field = root.querySelector<HTMLElement>(':scope > .' + classes.field);
    const buttons = root.querySelector<HTMLElement>(
      ':scope > .' + classes.buttons
    );
    const input = field?.querySelector<HTMLInputElement>(
      ':scope > input[type=number].' + classes.input
    );
    function spinner(action: string) {
      const button = buttons?.querySelector<HTMLButtonElement>(
        ':scope > button[type=button][data-number-input-action=' + action + ']'
      );
      const icon = button?.querySelector(':scope > span.' + classes.icon);
      return button && icon ? { button, icon } : undefined;
    }
    const up = spinner('increment');
    const down = spinner('decrement');
    if (
      field &&
      buttons &&
      input &&
      up &&
      down &&
      (['id', 'name', 'form'] as const).every(
        name =>
          options[name] === undefined ||
          input.getAttribute(name) === options[name]
      )
    )
      return { root, field, buttons, input, up, down };
  }
  return;
}

function claim(host: HTMLElement, options: NumberInputOptions) {
  const elements = existing(host, options);
  if (!elements) return;
  const { root, field, buttons, input, up, down } = elements;
  const read = (name: string) => input.getAttribute(name) ?? undefined;
  const defaults: NumberInputOptions = {
    as: options.as ?? 'div',
    className: [...root.classList]
      .filter(name => name !== classes.root)
      .join(' '),
    variant: root.dataset['variant'] === 'flat' ? 'flat' : 'default',
    id: read('id'),
    name: read('name'),
    form: read('form'),
    ariaLabel: read('aria-label'),
    ariaLabelledBy: read('aria-labelledby'),
    ariaDescribedBy: read('aria-describedby'),
    placeholder: read('placeholder'),
    incrementLabel: up.button.ariaLabel ?? undefined,
    decrementLabel: down.button.ariaLabel ?? undefined,
    disabled: input.disabled,
    required: input.required,
    readOnly: input.readOnly,
    defaultValue: parseNumberInputValue(input.defaultValue),
    min: parseNumberInputValue(input.min),
    max: parseNumberInputValue(input.max),
    step: resolveStep(input.step === 'any' ? 'any' : Number(input.step))
  };
  const css = root.style.cssText;
  const dir = root.getAttribute('dir') ?? undefined;
  const restore = [
    root,
    input,
    field,
    buttons,
    up.button,
    down.button,
    up.icon,
    down.icon
  ].map(rememberAttributes);

  // React prints both disabled and data-disabled on spinner buttons.
  // The binding manages the native disabled state from here.
  up.button.removeAttribute('data-disabled');
  down.button.removeAttribute('data-disabled');

  return { elements, defaults, css, dir, restore };
}

export function mountNumberInput(
  host: HTMLElement,
  options: NumberInputOptions = {}
): MountedControl<NumberInputOptions> {
  return mount(host, options, bindNumberInput, claim(host, options));
}

export type ClientNumberInputOptions = Omit<NumberInputOptions, 'hydrate'> & {
  readonly hydrate?: never;
};

/** Always create a new field. Bundlers can omit the server markup reader. */
export function mountClientNumberInput(
  host: HTMLElement,
  options: ClientNumberInputOptions = {}
): MountedControl<ClientNumberInputOptions> {
  return mount(host, options, bindNumberInput);
}

/** The browser owns the live value, submission and reset. */
export type NativeNumberInputOptions = Omit<
  ClientNumberInputOptions,
  'value' | 'onChange'
> & {
  readonly value?: never;
  readonly onChange?: never;
};

/** Append an uncontrolled field. Use onInput for edits or read the form on submit. */
export function mountNativeNumberInput(
  host: HTMLElement,
  options: NativeNumberInputOptions = {}
): MountedControl<NativeNumberInputOptions> {
  return mount(host, options, bindNativeNumberInput);
}

function mount(
  host: HTMLElement,
  options: NumberInputOptions,
  connect: typeof bindNativeNumberInput,
  claimed?: ReturnType<typeof claim>
): MountedControl<NumberInputOptions> {
  const el = host.ownerDocument.createElement.bind(host.ownerDocument);
  const bind = createRefBinding<HTMLInputElement>();
  function create() {
    const root = el(options.as ?? 'div');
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
    return { root, field, buttons, input, up, down };
  }
  const elements = claimed?.elements ?? create();
  const { field, buttons, input, up, down } = elements;
  let root = elements.root;
  activeControls.add(root);
  const defaults = claimed?.defaults;
  let current = options;
  let previousStyle: boolean | undefined;
  let controller: ReturnType<typeof bindNativeNumberInput> | undefined;
  let form: HTMLFormElement | null = null;
  let destroyed = false;
  let moving = false;
  let steppingKey: KeyboardEvent | undefined;

  function sync() {
    root.toggleAttribute('data-disabled', input.disabled);
    root.toggleAttribute('data-readonly', input.readOnly);
    const disabled =
      input.disabled ||
      input.readOnly ||
      input.step.trim().toLowerCase() === 'any';
    up.button.toggleAttribute('disabled', disabled);
    down.button.toggleAttribute('disabled', disabled);
  }

  function commit(value: number, event?: Event) {
    if (destroyed || moving || input.readOnly || input.matches(':disabled'))
      return;
    if (!input.validity.badInput)
      current.onChange?.(value, event ?? steppingKey);
    // A controlled parent can accept, transform or decline the edit.
    if (
      current.value !== undefined &&
      (input.validity.badInput ||
        input.value !== formatNumberInputValue(current.value))
    ) {
      controller?.setValue?.(current.value);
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

  function move(replacement: HTMLElement) {
    if (root === replacement) return;
    activeControls.delete(root);
    activeControls.add(replacement);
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

  function update(snapshot: NumberInputOptions) {
    if (destroyed) return;
    const next: NumberInputOptions = defaults
      ? { ...defaults, ...snapshot }
      : snapshot;
    const initial = !controller;
    const changed = !Object.is(current.value, next.value);
    current = next;
    const stale = () => destroyed || current !== next;
    attribute(input, 'form', next.form);
    if (input.form !== form) {
      controller?.destroy();
      controller = undefined;
      form = input.form;
    }

    const styled = next.styled ?? true;
    const tag = next.as ?? 'div';
    if (root.localName !== tag) {
      move(el(tag));
      // A focus listener can tear down the binding or replace its options.
      if (stale()) return;
    }
    frame(root, styled ? classes.root : '', next);
    if (claimed && !next.style) root.style.cssText = claimed.css;
    attribute(root, 'data-variant', resolveVariant(next.variant));
    if (next.width !== undefined) root.style.width = formatSize(next.width);
    attribute(root, 'dir', next.dir ?? claimed?.dir);
    if (previousStyle !== styled) {
      previousStyle = styled;
      field.className = styled ? classes.field : '';
      input.className = styled ? classes.input : '';
      buttons.className = styled ? classes.buttons : '';
      up.button.className = down.button.className = styled
        ? classes.button
        : '';
      up.icon.className = styled ? classes.icon + ' ' + classes.iconUp : '';
      down.icon.className = styled ? classes.icon + ' ' + classes.iconDown : '';
      up.icon.textContent = styled ? '' : '▲';
      down.icon.textContent = styled ? '' : '▼';
    }
    attribute(
      up.button,
      'aria-label',
      next.incrementLabel ?? NUMBER_INPUT_DEFAULT_INCREMENT_LABEL
    );
    attribute(
      down.button,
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
    input.toggleAttribute('required', Boolean(next.required));
    input.toggleAttribute('readonly', Boolean(next.readOnly));
    input.toggleAttribute('disabled', Boolean(next.disabled));
    if (stale()) return;

    // Native reset and immediate FormData reads use the value attribute.
    // Avoid assigning the live value on unrelated renders or a draft echo.
    const resetValue = next.value ?? next.defaultValue;
    if (initial && !claimed)
      input.defaultValue = formatNumberInputValue(resetValue);
    else setNumberInputDefault(input, resetValue);
    if (
      next.value !== undefined &&
      (initial || changed || next.disabled || next.readOnly) &&
      (input.validity.badInput || !Object.is(input.valueAsNumber, next.value))
    ) {
      input.value = formatNumberInputValue(next.value);
    }
    if (controller) controller.sync();
    else {
      controller = connect(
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
      if (claimed) {
        const value = input.value;
        move(elements.root);
        up.icon.textContent = down.icon.textContent = '';
        for (const undo of claimed.restore) undo();
        if (input.value !== value) input.value = value;
      } else root.remove();
      activeControls.delete(root);
    }
  };
}
