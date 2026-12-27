import {
  NUMBER_INPUT_BUTTONS_CLASS_NAME,
  NUMBER_INPUT_BUTTON_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  NUMBER_INPUT_FIELD_CLASS_NAME,
  NUMBER_INPUT_ICON_CLASS_NAME,
  NUMBER_INPUT_ICON_DOWN_CLASS_NAME,
  NUMBER_INPUT_ICON_UP_CLASS_NAME,
  NUMBER_INPUT_INPUT_CLASS_NAME,
  formatNumberInputValue,
  normalizeZero,
  parseNumberInputValue,
  stepNumberInputElement,
  type NumberInputStepDirection,
  type NumberInputVariant
} from './step';

export {
  NUMBER_INPUT_BUTTONS_CLASS_NAME,
  NUMBER_INPUT_BUTTON_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  NUMBER_INPUT_FIELD_CLASS_NAME,
  NUMBER_INPUT_ICON_CLASS_NAME,
  NUMBER_INPUT_ICON_DOWN_CLASS_NAME,
  NUMBER_INPUT_ICON_UP_CLASS_NAME,
  NUMBER_INPUT_INPUT_CLASS_NAME,
  formatNumberInputValue,
  parseNumberInputValue,
  stepNumberInputElement,
  type NumberInputStepDirection,
  type NumberInputVariant
};

export type NumberInputStep = number | 'any';

export type NumberInputConstraints = {
  readonly min?: number | undefined;
  readonly max?: number | undefined;
  readonly step?: NumberInputStep | undefined;
  readonly stepBase?: number | undefined;
};

export type NumberInputStateOptions = NumberInputConstraints & {
  readonly value?: number | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly variant?: NumberInputVariant | undefined;
  readonly id?: string | undefined;
  readonly name?: string | undefined;
  readonly ariaLabel?: string | undefined;
  readonly ariaLabelledBy?: string | undefined;
  readonly ariaDescribedBy?: string | undefined;
  readonly incrementLabel?: string | undefined;
  readonly decrementLabel?: string | undefined;
};

export type NumberInputState = {
  readonly value: number | undefined;
  readonly inputValue: string;
  readonly min: number | undefined;
  readonly max: number | undefined;
  readonly step: NumberInputStep;
  readonly stepBase: number | undefined;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly buttonsDisabled: boolean;
  readonly variant: NumberInputVariant;
  readonly id: string | undefined;
  readonly name: string | undefined;
  readonly ariaLabel: string | undefined;
  readonly ariaLabelledBy: string | undefined;
  readonly ariaDescribedBy: string | undefined;
  readonly incrementLabel: string;
  readonly decrementLabel: string;
};

export type NumberInputClassOptions = {
  readonly styled?: boolean | undefined;
  readonly className?: string | undefined;
};

export type NumberInputRootAttributes = {
  readonly 'data-variant': NumberInputVariant;
  readonly 'data-disabled'?: '';
  readonly 'data-readonly'?: '';
  readonly class?: string;
};

export type NumberInputFieldAttributes = {
  readonly class?: string;
};

export type NumberInputInputAttributes = {
  readonly type: 'number';
  readonly value: string;
  readonly step: NumberInputStep;
  readonly min?: number;
  readonly max?: number;
  readonly id?: string;
  readonly name?: string;
  readonly disabled?: true;
  readonly readonly?: true;
  readonly 'aria-label'?: string;
  readonly 'aria-labelledby'?: string;
  readonly 'aria-describedby'?: string;
  readonly class?: string;
};

export type NumberInputButtonAttributes = {
  readonly type: 'button';
  readonly 'aria-label': string;
  readonly 'data-number-input-action': 'increment' | 'decrement';
  readonly disabled?: true;
  readonly class?: string;
};

export type NumberInputControllerOptions = {
  readonly input?: HTMLInputElement | undefined;
  readonly incrementButton?: HTMLButtonElement | undefined;
  readonly decrementButton?: HTMLButtonElement | undefined;
  readonly value?: number | undefined;
  readonly min?: number | undefined;
  readonly max?: number | undefined;
  readonly step?: NumberInputStep | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly variant?: NumberInputVariant | undefined;
  readonly incrementLabel?: string | undefined;
  readonly decrementLabel?: string | undefined;
  readonly styled?: boolean | undefined;
  readonly onChange?: ((value: number, event?: Event) => void) | undefined;
};

export type NumberInputController = {
  readonly getValue: () => number | undefined;
  readonly getState: () => NumberInputState;
  readonly setValue: (value: number | undefined) => void;
  readonly stepUp: (count?: number) => number | undefined;
  readonly stepDown: (count?: number) => number | undefined;
  readonly sync: () => void;
  readonly destroy: () => void;
};

type ScaledDecimal = {
  readonly digits: bigint;
  readonly scale: number;
};

function joinClassNames(
  ...parts: readonly (string | undefined | false)[]
): string | undefined {
  const tokens: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    for (const token of part.trim().split(/\s+/)) {
      if (token && !tokens.includes(token)) {
        tokens.push(token);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

function parseDecimal(value: number): ScaledDecimal {
  const normalized = normalizeZero(value);
  const str = String(normalized);
  const [mantissa = '0', expPart] = str.split(/[eE]/);
  const exp = expPart ? Number.parseInt(expPart, 10) : 0;
  const negative = mantissa.startsWith('-');
  const unsigned = negative ? mantissa.slice(1) : mantissa;
  const [intPart = '0', fracPart = ''] = unsigned.split('.');
  const rawDigits = `${intPart}${fracPart}`;
  const rawScale = fracPart.length - exp;
  if (rawScale >= 0) {
    const digits = BigInt(rawDigits || '0');
    return { digits: negative ? -digits : digits, scale: rawScale };
  }
  const digits = BigInt(`${rawDigits || '0'}${'0'.repeat(-rawScale)}`);
  return { digits: negative ? -digits : digits, scale: 0 };
}

function scaleTo(decimal: ScaledDecimal, targetScale: number): bigint {
  const diff = targetScale - decimal.scale;
  return diff > 0 ? decimal.digits * 10n ** BigInt(diff) : decimal.digits;
}

function scaledToNumber(digits: bigint, scale: number): number {
  if (digits === 0n) {
    return 0;
  }
  const negative = digits < 0n;
  const absStr = (negative ? -digits : digits).toString();
  if (scale <= 0) {
    return Number(`${negative ? '-' : ''}${absStr}`);
  }
  const padded = absStr.padStart(scale + 1, '0');
  const intPart = padded.slice(0, -scale);
  const fracPart = padded.slice(-scale).replace(/0+$/, '');
  const formatted = fracPart ? `${intPart}.${fracPart}` : intPart;
  return normalizeZero(Number(`${negative ? '-' : ''}${formatted}`));
}

function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  const r = a % b;
  return r !== 0n && r < 0n !== b < 0n ? q - 1n : q;
}

function ceilDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  const r = a % b;
  return r !== 0n && r < 0n === b < 0n ? q + 1n : q;
}

function resolveFiniteNumber(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value)
    ? normalizeZero(value)
    : undefined;
}

function resolveStep(step: NumberInputStep | undefined): NumberInputStep {
  if (step === 'any') {
    return 'any';
  }
  if (step !== undefined && Number.isFinite(step) && step > 0) {
    return normalizeZero(step);
  }
  return 1;
}

export function stepNumberValue(
  currentValue: number | undefined,
  direction: NumberInputStepDirection,
  constraints: NumberInputConstraints = {},
  count = 1
): number | undefined {
  const step = resolveStep(constraints.step);
  if (step === 'any' || !Number.isInteger(count)) {
    return undefined;
  }
  if (count === 0) {
    return resolveFiniteNumber(currentValue);
  }

  const effectiveDirection: NumberInputStepDirection =
    count < 0 ? (direction === 'up' ? 'down' : 'up') : direction;
  const steps = BigInt(Math.abs(count));

  const min = resolveFiniteNumber(constraints.min);
  const max = resolveFiniteNumber(constraints.max);
  const base = resolveFiniteNumber(constraints.stepBase) ?? min ?? 0;
  const current = resolveFiniteNumber(currentValue);

  const stepDec = parseDecimal(step);
  const baseDec = parseDecimal(base);
  const minDec = min !== undefined ? parseDecimal(min) : undefined;
  const maxDec = max !== undefined ? parseDecimal(max) : undefined;
  const currentDec = current !== undefined ? parseDecimal(current) : undefined;

  const maxScale = Math.max(
    stepDec.scale,
    baseDec.scale,
    minDec?.scale ?? 0,
    maxDec?.scale ?? 0,
    currentDec?.scale ?? 0
  );

  const stepB = scaleTo(stepDec, maxScale);
  const baseB = scaleTo(baseDec, maxScale);
  const minB = minDec ? scaleTo(minDec, maxScale) : undefined;
  const maxB = maxDec ? scaleTo(maxDec, maxScale) : undefined;

  const lowestValid =
    minB !== undefined
      ? baseB + ceilDiv(minB - baseB, stepB) * stepB
      : undefined;
  const highestValid =
    maxB !== undefined
      ? baseB + floorDiv(maxB - baseB, stepB) * stepB
      : undefined;

  if (
    lowestValid !== undefined &&
    highestValid !== undefined &&
    lowestValid > highestValid
  ) {
    return undefined;
  }

  if (currentDec === undefined) {
    if (effectiveDirection === 'up') {
      if (lowestValid !== undefined && 0n < lowestValid) {
        return scaledToNumber(lowestValid, maxScale);
      }
      if (highestValid !== undefined && 0n > highestValid) {
        return scaledToNumber(highestValid, maxScale);
      }
      const next =
        0n % stepB === ((baseB % stepB) + stepB) % stepB
          ? steps * stepB
          : baseB + ceilDiv(-baseB, stepB) * stepB + (steps - 1n) * stepB;
      if (highestValid !== undefined && next > highestValid) {
        return scaledToNumber(highestValid, maxScale);
      }
      return scaledToNumber(next, maxScale);
    }

    if (highestValid !== undefined && 0n > highestValid) {
      return scaledToNumber(highestValid, maxScale);
    }
    if (lowestValid !== undefined && 0n < lowestValid) {
      return scaledToNumber(lowestValid, maxScale);
    }
    const next =
      0n % stepB === ((baseB % stepB) + stepB) % stepB
        ? -steps * stepB
        : baseB + floorDiv(-baseB, stepB) * stepB - (steps - 1n) * stepB;
    if (lowestValid !== undefined && next < lowestValid) {
      return scaledToNumber(lowestValid, maxScale);
    }
    return scaledToNumber(next, maxScale);
  }

  const valB = scaleTo(currentDec, maxScale);
  const diff = valB - baseB;
  const remainder = diff % stepB;

  let candidate: bigint;
  if (remainder === 0n) {
    candidate =
      effectiveDirection === 'up' ? valB + stepB * steps : valB - stepB * steps;
  } else if (effectiveDirection === 'up') {
    candidate = baseB + ceilDiv(diff, stepB) * stepB + (steps - 1n) * stepB;
  } else {
    candidate = baseB + floorDiv(diff, stepB) * stepB - (steps - 1n) * stepB;
  }

  if (effectiveDirection === 'up') {
    if (lowestValid !== undefined && candidate < lowestValid) {
      candidate = lowestValid;
    }
    if (maxB !== undefined && highestValid !== undefined && candidate > maxB) {
      if (valB >= highestValid) {
        candidate = valB;
      } else {
        candidate = highestValid;
      }
    }
  } else {
    if (highestValid !== undefined && candidate > highestValid) {
      candidate = highestValid;
    }
    if (minB !== undefined && lowestValid !== undefined && candidate < minB) {
      if (valB <= lowestValid) {
        candidate = valB;
      } else {
        candidate = lowestValid;
      }
    }
  }

  return scaledToNumber(candidate, maxScale);
}

export function createNumberInputState(
  options: NumberInputStateOptions = {}
): NumberInputState {
  const value = resolveFiniteNumber(options.value);
  const disabled = Boolean(options.disabled);
  const readOnly = Boolean(options.readOnly);
  const variant: NumberInputVariant =
    options.variant === 'flat' ? 'flat' : 'default';

  return {
    value,
    inputValue: formatNumberInputValue(value),
    min: resolveFiniteNumber(options.min),
    max: resolveFiniteNumber(options.max),
    step: resolveStep(options.step),
    stepBase: resolveFiniteNumber(options.stepBase),
    disabled,
    readOnly,
    buttonsDisabled: disabled || readOnly,
    variant,
    id: options.id,
    name: options.name,
    ariaLabel: options.ariaLabel,
    ariaLabelledBy: options.ariaLabelledBy,
    ariaDescribedBy: options.ariaDescribedBy,
    incrementLabel:
      options.incrementLabel ?? NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
    decrementLabel:
      options.decrementLabel ?? NUMBER_INPUT_DEFAULT_DECREMENT_LABEL
  };
}

export function getNumberInputRootAttributes(
  state: Pick<NumberInputState, 'variant' | 'disabled' | 'readOnly'>,
  options?: NumberInputClassOptions
): NumberInputRootAttributes {
  const className = joinClassNames(
    options?.styled ? NUMBER_INPUT_CLASS_NAME : undefined,
    options?.className
  );
  return {
    'data-variant': state.variant,
    ...(state.disabled ? { 'data-disabled': '' as const } : {}),
    ...(state.readOnly ? { 'data-readonly': '' as const } : {}),
    ...(className ? { class: className } : {})
  };
}

export function getNumberInputFieldAttributes(
  options?: NumberInputClassOptions
): NumberInputFieldAttributes {
  const className = joinClassNames(
    options?.styled ? NUMBER_INPUT_FIELD_CLASS_NAME : undefined,
    options?.className
  );
  return className ? { class: className } : {};
}

export function getNumberInputInputAttributes(
  state: Pick<
    NumberInputState,
    | 'inputValue'
    | 'min'
    | 'max'
    | 'step'
    | 'id'
    | 'name'
    | 'disabled'
    | 'readOnly'
    | 'ariaLabel'
    | 'ariaLabelledBy'
    | 'ariaDescribedBy'
  >,
  options?: NumberInputClassOptions
): NumberInputInputAttributes {
  const className = joinClassNames(
    options?.styled ? NUMBER_INPUT_INPUT_CLASS_NAME : undefined,
    options?.className
  );
  return {
    type: 'number',
    value: state.inputValue,
    step: state.step,
    ...(state.min !== undefined ? { min: state.min } : {}),
    ...(state.max !== undefined ? { max: state.max } : {}),
    ...(state.id !== undefined ? { id: state.id } : {}),
    ...(state.name !== undefined ? { name: state.name } : {}),
    ...(state.disabled ? { disabled: true as const } : {}),
    ...(state.readOnly ? { readonly: true as const } : {}),
    ...(state.ariaLabel !== undefined ? { 'aria-label': state.ariaLabel } : {}),
    ...(state.ariaLabelledBy !== undefined
      ? { 'aria-labelledby': state.ariaLabelledBy }
      : {}),
    ...(state.ariaDescribedBy !== undefined
      ? { 'aria-describedby': state.ariaDescribedBy }
      : {}),
    ...(className ? { class: className } : {})
  };
}

export function getNumberInputButtonAttributes(
  state: Pick<
    NumberInputState,
    'buttonsDisabled' | 'incrementLabel' | 'decrementLabel'
  >,
  direction: NumberInputStepDirection,
  options?: NumberInputClassOptions
): NumberInputButtonAttributes {
  const className = joinClassNames(
    options?.styled ? NUMBER_INPUT_BUTTON_CLASS_NAME : undefined,
    options?.className
  );
  return {
    type: 'button',
    'aria-label':
      direction === 'up' ? state.incrementLabel : state.decrementLabel,
    'data-number-input-action': direction === 'up' ? 'increment' : 'decrement',
    ...(state.buttonsDisabled ? { disabled: true as const } : {}),
    ...(className ? { class: className } : {})
  };
}

function parseOptionalNumberAttr(attr: string | null): number | undefined {
  if (attr === null || attr.trim() === '') {
    return undefined;
  }
  const parsed = Number(attr);
  return Number.isFinite(parsed) ? normalizeZero(parsed) : undefined;
}

function parseStepAttr(attr: string | null): NumberInputStep {
  if (attr === null || attr.trim() === '') {
    return 1;
  }
  if (attr.trim().toLowerCase() === 'any') {
    return 'any';
  }
  const parsed = Number(attr);
  return Number.isFinite(parsed) && parsed > 0 ? normalizeZero(parsed) : 1;
}

function resolveButton(
  root: HTMLElement,
  direction: NumberInputStepDirection,
  explicit?: HTMLButtonElement
): HTMLButtonElement | null {
  if (explicit) {
    return explicit;
  }
  const action = direction === 'up' ? 'increment' : 'decrement';
  const byAction = root.querySelector<HTMLButtonElement>(
    `button[data-number-input-action="${action}"]`
  );
  if (byAction) {
    return byAction;
  }
  const byTestId = root.querySelector<HTMLButtonElement>(
    `button[data-testid="${action}"]`
  );
  if (byTestId) {
    return byTestId;
  }
  const iconClass =
    direction === 'up'
      ? NUMBER_INPUT_ICON_UP_CLASS_NAME
      : NUMBER_INPUT_ICON_DOWN_CLASS_NAME;
  const icon = root.querySelector(`.${iconClass}`);
  const iconButton = icon?.closest('button');
  if (iconButton instanceof HTMLButtonElement) {
    return iconButton;
  }
  if (root.querySelector('button[data-number-input-action]')) {
    return null;
  }
  const buttons = Array.from(
    root.querySelectorAll<HTMLButtonElement>('button')
  ).filter(button => {
    const typeAttr = button.getAttribute('type')?.toLowerCase();
    return typeAttr !== 'submit' && typeAttr !== 'reset';
  });
  if (buttons.length >= 2) {
    return (direction === 'up' ? buttons[0] : buttons[1]) ?? null;
  }
  return null;
}

function hasAccessibleName(button: HTMLButtonElement): boolean {
  if (
    button.hasAttribute('aria-label') ||
    button.hasAttribute('aria-labelledby')
  ) {
    return true;
  }
  return button.textContent.trim().length > 0;
}

function getFormDataEntryIndex(
  form: HTMLFormElement,
  target: HTMLInputElement
): number {
  const { name } = target;
  if (!name) {
    return -1;
  }
  let index = 0;
  for (const el of Array.from(form.elements)) {
    if (el === target) {
      return index;
    }
    if (el.getAttribute('name') !== name || el.matches(':disabled')) {
      continue;
    }
    if (el instanceof HTMLInputElement) {
      const type = el.type.toLowerCase();
      if (
        type === 'button' ||
        type === 'submit' ||
        type === 'reset' ||
        type === 'image'
      ) {
        continue;
      }
      if (type === 'checkbox' || type === 'radio') {
        if (el.checked) {
          index += 1;
        }
        continue;
      }
      if (type === 'file') {
        index += Math.max(1, el.files?.length ?? 0);
        continue;
      }
      index += 1;
    } else if (el instanceof HTMLTextAreaElement) {
      index += 1;
    } else if (el instanceof HTMLSelectElement) {
      index += el.selectedOptions.length;
    }
  }
  return -1;
}

export function createNumberInputController(
  root: HTMLElement,
  options: NumberInputControllerOptions = {}
): NumberInputController {
  const input =
    options.input ??
    root.querySelector<HTMLInputElement>('input[type="number"]') ??
    root.querySelector<HTMLInputElement>('input');
  if (!input) {
    throw new Error(
      'createNumberInputController requires an <input> element inside the root element or via options.input.'
    );
  }

  const incrementButton = resolveButton(root, 'up', options.incrementButton);
  const decrementButton = resolveButton(root, 'down', options.decrementButton);

  const managedAttrs: Array<{
    readonly el: HTMLElement;
    readonly name: string;
    readonly previous: string | null;
  }> = [];
  const trackedKeys = new WeakMap<HTMLElement, Set<string>>();

  const trackAttr = (el: HTMLElement, name: string) => {
    let keys = trackedKeys.get(el);
    if (!keys) {
      keys = new Set();
      trackedKeys.set(el, keys);
    }
    if (!keys.has(name)) {
      keys.add(name);
      managedAttrs.push({ el, name, previous: el.getAttribute(name) });
    }
  };

  const setManagedAttr = (el: HTMLElement, name: string, value: string) => {
    trackAttr(el, name);
    el.setAttribute(name, value);
  };

  const removeManagedAttr = (el: HTMLElement, name: string) => {
    trackAttr(el, name);
    el.removeAttribute(name);
  };

  const incrementLabel =
    options.incrementLabel ?? NUMBER_INPUT_DEFAULT_INCREMENT_LABEL;
  const decrementLabel =
    options.decrementLabel ?? NUMBER_INPUT_DEFAULT_DECREMENT_LABEL;

  if (input.type !== 'number') {
    setManagedAttr(input, 'type', 'number');
  }
  if (options.min !== undefined) {
    setManagedAttr(input, 'min', String(options.min));
  }
  if (options.max !== undefined) {
    setManagedAttr(input, 'max', String(options.max));
  }
  if (options.step !== undefined) {
    setManagedAttr(input, 'step', String(options.step));
  }
  if (options.disabled !== undefined) {
    if (options.disabled) {
      setManagedAttr(input, 'disabled', '');
    } else if (input.hasAttribute('disabled')) {
      removeManagedAttr(input, 'disabled');
    }
  }
  if (options.readOnly !== undefined) {
    if (options.readOnly) {
      setManagedAttr(input, 'readonly', '');
    } else if (input.hasAttribute('readonly')) {
      removeManagedAttr(input, 'readonly');
    }
  }
  if (options.value !== undefined) {
    input.value = formatNumberInputValue(options.value);
  }
  if (options.variant !== undefined) {
    setManagedAttr(root, 'data-variant', options.variant);
  }

  const addedClasses: Array<{
    readonly el: HTMLElement;
    readonly token: string;
  }> = [];

  const addManagedClass = (el: HTMLElement | null, token: string) => {
    if (!el || el.classList.contains(token)) {
      return;
    }
    el.classList.add(token);
    addedClasses.push({ el, token });
  };

  if (options.styled) {
    addManagedClass(root, NUMBER_INPUT_CLASS_NAME);
    addManagedClass(input, NUMBER_INPUT_INPUT_CLASS_NAME);
    addManagedClass(incrementButton, NUMBER_INPUT_BUTTON_CLASS_NAME);
    addManagedClass(decrementButton, NUMBER_INPUT_BUTTON_CLASS_NAME);
  }

  const readState = (): NumberInputState => {
    const rawValue = parseNumberInputValue(input.value);
    const variantAttr = root.getAttribute('data-variant');
    const variant: NumberInputVariant =
      variantAttr === 'flat' ? 'flat' : 'default';
    return createNumberInputState({
      value: Number.isNaN(rawValue) ? undefined : rawValue,
      min: parseOptionalNumberAttr(input.getAttribute('min')),
      max: parseOptionalNumberAttr(input.getAttribute('max')),
      step: parseStepAttr(input.getAttribute('step')),
      disabled: input.disabled,
      readOnly: input.readOnly,
      variant,
      id: input.id || undefined,
      name: input.name || undefined,
      ariaLabel: input.getAttribute('aria-label') ?? undefined,
      ariaLabelledBy: input.getAttribute('aria-labelledby') ?? undefined,
      ariaDescribedBy: input.getAttribute('aria-describedby') ?? undefined,
      incrementLabel,
      decrementLabel
    });
  };

  let currentState = readState();

  const syncButton = (
    button: HTMLButtonElement | null,
    direction: NumberInputStepDirection,
    state: NumberInputState
  ) => {
    if (!button) {
      return;
    }
    const targetButton = button;
    const action = direction === 'up' ? 'increment' : 'decrement';
    if (targetButton.getAttribute('type') !== 'button') {
      setManagedAttr(targetButton, 'type', 'button');
    }
    if (!targetButton.hasAttribute('data-number-input-action')) {
      setManagedAttr(targetButton, 'data-number-input-action', action);
    }
    if (!hasAccessibleName(targetButton)) {
      setManagedAttr(
        targetButton,
        'aria-label',
        direction === 'up' ? state.incrementLabel : state.decrementLabel
      );
    }
    if (state.buttonsDisabled) {
      setManagedAttr(targetButton, 'disabled', '');
    } else if (targetButton.hasAttribute('disabled')) {
      removeManagedAttr(targetButton, 'disabled');
    }
  };

  let disposed = false;

  const sync = () => {
    if (disposed) {
      return;
    }
    currentState = readState();
    if (currentState.disabled) {
      setManagedAttr(root, 'data-disabled', '');
    } else if (root.hasAttribute('data-disabled')) {
      removeManagedAttr(root, 'data-disabled');
    }
    if (currentState.readOnly) {
      setManagedAttr(root, 'data-readonly', '');
    } else if (root.hasAttribute('data-readonly')) {
      removeManagedAttr(root, 'data-readonly');
    }
    if (!root.hasAttribute('data-variant')) {
      setManagedAttr(root, 'data-variant', currentState.variant);
    }
    syncButton(incrementButton, 'up', currentState);
    syncButton(decrementButton, 'down', currentState);
  };

  let pendingBlurCommit = false;
  let hasValueOrEdited = !Number.isNaN(parseNumberInputValue(input.value));
  let earlyResetTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingResetTimer: ReturnType<typeof setTimeout> | undefined;
  let lastResetClickEvent: Event | null = null;
  let pendingResetEvent: Event | null = null;
  let deferredBlurEvent: FocusEvent | null = null;
  let pendingResetOverride: { formatted: string; hasValue: boolean } | null =
    null;

  const isResetDispatching = (): boolean =>
    pendingResetEvent !== null && pendingResetEvent.eventPhase !== 0;

  const clearEarlyResetTimer = () => {
    if (earlyResetTimer !== undefined) {
      clearTimeout(earlyResetTimer);
      earlyResetTimer = undefined;
    }
    lastResetClickEvent = null;
  };

  const clearPendingResetState = () => {
    if (pendingResetTimer !== undefined) {
      clearTimeout(pendingResetTimer);
      pendingResetTimer = undefined;
    }
    pendingResetEvent = null;
    deferredBlurEvent = null;
    pendingResetOverride = null;
  };

  const cancelPendingReset = () => {
    clearEarlyResetTimer();
    clearPendingResetState();
  };

  const applyPendingReset = (): boolean => {
    const resetEvent = pendingResetEvent;
    if (resetEvent !== null && resetEvent.eventPhase !== 0) {
      return false;
    }
    const blurEvent = deferredBlurEvent;
    const override = pendingResetOverride;
    cancelPendingReset();
    if (disposed || !resetEvent) {
      return false;
    }
    if (resetEvent.defaultPrevented) {
      if (blurEvent) {
        pendingBlurCommit = false;
        sync();
        const parsed = parseNumberInputValue(input.value);
        if (!Number.isNaN(parsed) || hasValueOrEdited) {
          options.onChange?.(parsed, blurEvent);
        }
      }
      return false;
    }
    pendingBlurCommit = false;
    if (override !== null) {
      input.value = override.formatted;
      hasValueOrEdited = override.hasValue;
    } else {
      hasValueOrEdited = !Number.isNaN(parseNumberInputValue(input.value));
    }
    sync();
    return true;
  };

  const isSpinButtonTarget = (target: EventTarget | null): boolean =>
    target instanceof Node &&
    (target === incrementButton ||
      target === decrementButton ||
      Boolean(incrementButton?.contains(target)) ||
      Boolean(decrementButton?.contains(target)));

  const performStep = (
    direction: NumberInputStepDirection,
    count = 1,
    event?: Event
  ): number | undefined => {
    const resetting = isResetDispatching();
    if (!resetting) {
      applyPendingReset();
    }
    pendingBlurCommit = false;
    const previousValue = input.value;
    const nextValue = stepNumberInputElement(input, direction, count, {
      commit: true
    });
    if (nextValue === undefined) {
      return undefined;
    }
    const hasValue = !Number.isNaN(nextValue);
    if (resetting) {
      deferredBlurEvent = null;
      pendingResetOverride = { formatted: input.value, hasValue };
    }
    hasValueOrEdited = hasValue;
    sync();
    if (input.value !== previousValue) {
      input.dispatchEvent(
        new Event('input', { bubbles: true, composed: true })
      );
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    options.onChange?.(nextValue, event);
    return nextValue;
  };

  const onIncrementClick = (event: MouseEvent) => {
    performStep('up', 1, event);
  };

  const onDecrementClick = (event: MouseEvent) => {
    performStep('down', 1, event);
  };

  const onInputBlur = (event: FocusEvent) => {
    if (isSpinButtonTarget(event.relatedTarget)) {
      pendingBlurCommit = true;
      return;
    }
    if (isResetDispatching()) {
      deferredBlurEvent = event;
      pendingBlurCommit = false;
      return;
    }
    if (applyPendingReset()) {
      pendingBlurCommit = false;
      return;
    }
    pendingBlurCommit = false;
    sync();
    const parsed = parseNumberInputValue(input.value);
    if (!Number.isNaN(parsed) || hasValueOrEdited) {
      options.onChange?.(parsed, event);
    }
  };

  const onButtonBlur = (event: FocusEvent) => {
    const related = event.relatedTarget;
    if (related === input) {
      pendingBlurCommit = false;
      return;
    }
    if (isSpinButtonTarget(related)) {
      return;
    }
    if (isResetDispatching()) {
      if (pendingBlurCommit) {
        deferredBlurEvent = event;
        pendingBlurCommit = false;
      }
      return;
    }
    applyPendingReset();
    if (!pendingBlurCommit) {
      return;
    }
    pendingBlurCommit = false;
    sync();
    const parsed = parseNumberInputValue(input.value);
    if (!Number.isNaN(parsed) || hasValueOrEdited) {
      options.onChange?.(parsed, event);
    }
  };

  const onInputEvent = () => {
    if (isResetDispatching()) {
      deferredBlurEvent = null;
      pendingResetOverride = { formatted: input.value, hasValue: true };
    } else {
      cancelPendingReset();
    }
    hasValueOrEdited = true;
    sync();
  };

  const boundForm = input.form;
  const resetTarget: EventTarget | null = boundForm
    ? (input.ownerDocument.defaultView ?? input.ownerDocument)
    : null;
  const resetTargets: EventTarget[] = [];
  if (resetTarget) {
    resetTargets.push(resetTarget);
  }
  if (boundForm && boundForm !== resetTarget) {
    resetTargets.push(boundForm);
  }

  const onResetTriggerClick = (event: Event) => {
    if (
      !boundForm ||
      event === lastResetClickEvent ||
      !(event.target instanceof Element)
    ) {
      return;
    }
    const resetControl = event.target.closest<
      HTMLButtonElement | HTMLInputElement
    >('button, input');
    if (
      !resetControl ||
      resetControl.disabled ||
      resetControl.type !== 'reset' ||
      resetControl.form !== boundForm
    ) {
      return;
    }
    clearEarlyResetTimer();
    lastResetClickEvent = event;
    earlyResetTimer = setTimeout(applyPendingReset, 0);
  };

  const onFormReset = (event: Event) => {
    if (event.target !== boundForm || event === pendingResetEvent) {
      return;
    }
    clearPendingResetState();
    pendingResetEvent = event;
    pendingResetTimer = setTimeout(applyPendingReset, 0);
  };

  const flushAcceptedResetOverride = (): boolean => {
    if (
      pendingResetEvent?.eventPhase !== 0 ||
      pendingResetEvent.defaultPrevented ||
      pendingResetOverride === null
    ) {
      return false;
    }
    return applyPendingReset();
  };

  const onFormSubmit = (event: Event) => {
    if (event.target !== boundForm) {
      return;
    }
    flushAcceptedResetOverride();
  };

  const onFormData = (event: Event) => {
    if (!boundForm || event.target !== boundForm || !('formData' in event)) {
      return;
    }
    if (
      flushAcceptedResetOverride() &&
      input.name &&
      !input.disabled &&
      !input.matches(':disabled')
    ) {
      const { formData } = event as FormDataEvent;
      const entries = formData.getAll(input.name);
      const entryIndex = getFormDataEntryIndex(boundForm, input);
      if (entryIndex >= 0 && entryIndex < entries.length) {
        entries[entryIndex] = input.value;
        formData.delete(input.name);
        for (const entry of entries) {
          formData.append(input.name, entry);
        }
      }
    }
  };

  incrementButton?.addEventListener('click', onIncrementClick);
  decrementButton?.addEventListener('click', onDecrementClick);
  incrementButton?.addEventListener('blur', onButtonBlur);
  decrementButton?.addEventListener('blur', onButtonBlur);
  input.addEventListener('blur', onInputBlur);
  input.addEventListener('input', onInputEvent);
  for (const target of resetTargets) {
    target.addEventListener('click', onResetTriggerClick, true);
    target.addEventListener('reset', onFormReset, true);
    target.addEventListener('submit', onFormSubmit, true);
    target.addEventListener('formdata', onFormData, true);
  }

  sync();

  return {
    getValue: () => {
      flushAcceptedResetOverride();
      const parsed = parseNumberInputValue(input.value);
      return Number.isNaN(parsed) ? undefined : parsed;
    },
    getState: () => {
      flushAcceptedResetOverride();
      currentState = readState();
      return currentState;
    },
    setValue: value => {
      const formatted = formatNumberInputValue(value);
      const hasValue = value !== undefined && !Number.isNaN(value);
      if (pendingResetEvent !== null) {
        deferredBlurEvent = null;
        pendingResetOverride = { formatted, hasValue };
      }
      hasValueOrEdited = hasValue;
      input.value = formatted;
      sync();
    },
    stepUp: (count = 1) => performStep('up', count),
    stepDown: (count = 1) => performStep('down', count),
    sync,
    destroy: () => {
      disposed = true;
      cancelPendingReset();
      incrementButton?.removeEventListener('click', onIncrementClick);
      decrementButton?.removeEventListener('click', onDecrementClick);
      incrementButton?.removeEventListener('blur', onButtonBlur);
      decrementButton?.removeEventListener('blur', onButtonBlur);
      input.removeEventListener('blur', onInputBlur);
      input.removeEventListener('input', onInputEvent);
      for (const target of resetTargets) {
        target.removeEventListener('click', onResetTriggerClick, true);
        target.removeEventListener('reset', onFormReset, true);
        target.removeEventListener('submit', onFormSubmit, true);
        target.removeEventListener('formdata', onFormData, true);
      }
      for (const { el, token } of addedClasses) {
        el.classList.remove(token);
      }
      for (const { el, name, previous } of managedAttrs) {
        if (previous === null) {
          el.removeAttribute(name);
        } else {
          el.setAttribute(name, previous);
        }
      }
    }
  };
}
