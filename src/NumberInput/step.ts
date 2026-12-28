export const NUMBER_INPUT_CLASS_NAME = 'kit95-number-input';
export const NUMBER_INPUT_FIELD_CLASS_NAME = 'kit95-number-input__field';
export const NUMBER_INPUT_INPUT_CLASS_NAME = 'kit95-number-input__input';
export const NUMBER_INPUT_BUTTONS_CLASS_NAME = 'kit95-number-input__buttons';
export const NUMBER_INPUT_BUTTON_CLASS_NAME = 'kit95-number-input__button';
export const NUMBER_INPUT_ICON_CLASS_NAME = 'kit95-number-input__icon';
export const NUMBER_INPUT_ICON_UP_CLASS_NAME = 'kit95-number-input__icon--up';
export const NUMBER_INPUT_ICON_DOWN_CLASS_NAME =
  'kit95-number-input__icon--down';

export const NUMBER_INPUT_CLASS_NAMES = {
  root: NUMBER_INPUT_CLASS_NAME,
  field: NUMBER_INPUT_FIELD_CLASS_NAME,
  input: NUMBER_INPUT_INPUT_CLASS_NAME,
  buttons: NUMBER_INPUT_BUTTONS_CLASS_NAME,
  button: NUMBER_INPUT_BUTTON_CLASS_NAME,
  icon: NUMBER_INPUT_ICON_CLASS_NAME,
  iconUp: NUMBER_INPUT_ICON_UP_CLASS_NAME,
  iconDown: NUMBER_INPUT_ICON_DOWN_CLASS_NAME
} as const;

export const NUMBER_INPUT_DEFAULT_INCREMENT_LABEL = 'Increment';
export const NUMBER_INPUT_DEFAULT_DECREMENT_LABEL = 'Decrement';

export type NumberInputStep = number | 'any';

export type NumberInputVariant = 'default' | 'flat';
export type NumberInputStepDirection = 'up' | 'down';

// Browsers may increment by one on ArrowUp even when stepUp() rejects "any".
export function numberInputStepKey(
  event: Pick<KeyboardEvent, 'key' | 'defaultPrevented' | 'preventDefault'>,
  step: NumberInputStep,
  managed: boolean
): NumberInputStepDirection | undefined {
  if (event.defaultPrevented || (!managed && step !== 'any')) return;
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
  event.preventDefault();
  if (step === 'any') return;
  return event.key === 'ArrowUp' ? 'up' : 'down';
}

export function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

export function resolveFiniteNumber(
  value: number | undefined
): number | undefined {
  return value !== undefined && Number.isFinite(value)
    ? normalizeZero(value)
    : undefined;
}

export function resolveStep(
  step: NumberInputStep | undefined
): NumberInputStep {
  if (step === 'any') {
    return 'any';
  }
  if (step !== undefined && Number.isFinite(step) && step > 0) {
    return normalizeZero(step);
  }
  return 1;
}

export function resolveVariant(variant?: NumberInputVariant) {
  return variant === 'flat' ? 'flat' : 'default';
}

export function parseNumberInputValue(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return Number.NaN;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? normalizeZero(parsed) : Number.NaN;
}

export function formatNumberInputValue(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) {
    return '';
  }
  return String(normalizeZero(value));
}

// Native validation can run immediately after reset(), before submit or formdata.
// Keep the draft intact in case a later listener cancels the reset.
export function setNumberInputDefault(
  input: HTMLInputElement,
  value: number | undefined
) {
  const formatted = formatNumberInputValue(value);
  if (input.defaultValue === formatted) return;
  const target = input;
  const draft = target.value;
  target.defaultValue = formatted;
  if (target.value !== draft) target.value = draft;
}

export function stepNumberInputElement(
  input: HTMLInputElement,
  direction: NumberInputStepDirection,
  count = 1,
  options?: { readonly commit?: boolean }
): number | undefined {
  if (input.matches(':disabled') || input.readOnly) {
    return undefined;
  }

  const targetInput = input;
  const previousValue = targetInput.value;
  let nextValue = Number.NaN;
  let succeeded = false;

  try {
    if (direction === 'up') {
      targetInput.stepUp(count);
    } else {
      targetInput.stepDown(count);
    }
    nextValue = targetInput.valueAsNumber;
    succeeded = Number.isFinite(nextValue);
  } catch {
    return undefined;
  } finally {
    if (!options?.commit || !succeeded) {
      targetInput.value = previousValue;
    }
  }

  if (!succeeded) {
    return undefined;
  }

  return normalizeZero(nextValue);
}
