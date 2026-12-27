import type {
  NumberInputController,
  NumberInputControllerOptions,
  NumberInputState,
  NumberInputStateOptions,
  NumberInputStep
} from './core';
import { reconcileNumberInputEntry } from './formData';
import {
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  normalizeZero,
  type NumberInputVariant,
  formatNumberInputValue,
  parseNumberInputValue,
  stepNumberInputElement,
  type NumberInputStepDirection
} from './step';

export function formatSize(value: string | number): string {
  return typeof value === 'number' ? `${value}px` : value;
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
    buttonsDisabled: disabled || readOnly || options.step === 'any',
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

// Both mounts and existing markup need the same blur, step and reset behavior.
// The caller owns attribute updates and the lifetime of the elements.
export function bindNumberInput(
  element: HTMLInputElement,
  incrementButton: HTMLButtonElement | null,
  decrementButton: HTMLButtonElement | null,
  options: Pick<NumberInputControllerOptions, 'onChange'>,
  sync: () => void
): Omit<NumberInputController, 'getState'> & {
  flushAcceptedResetOverride: () => boolean;
} {
  const input = element;
  let disposed = false;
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
    const previousValue = input.value;
    const nextValue = stepNumberInputElement(input, direction, count, {
      commit: true
    });
    if (nextValue === undefined) {
      return undefined;
    }
    pendingBlurCommit = false;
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
    // Finish the previous reset before a new listener can cancel this one.
    if (pendingResetEvent?.defaultPrevented) {
      // A blur during the first reset still awaits a final decision.
      const blur = deferredBlurEvent;
      clearPendingResetState();
      deferredBlurEvent = blur;
    } else if (pendingResetEvent) {
      applyPendingReset();
    }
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
    const previousValue = input.value;
    if (flushAcceptedResetOverride()) {
      reconcileNumberInputEntry(
        (event as FormDataEvent).formData,
        input,
        previousValue
      );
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
    flushAcceptedResetOverride,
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
    }
  };
}
