import type {
  NumberInputController,
  NumberInputControllerOptions
} from './core';
import { reconcileNumberInputEntry } from './formData';
import {
  formatNumberInputValue,
  parseNumberInputValue,
  stepNumberInputElement,
  type NumberInputStepDirection
} from './step';

export function formatSize(value: string | number): string {
  return typeof value === 'number' ? `${value}px` : value;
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
  let hasValueOrEdited =
    input.defaultValue !== '' ||
    !Number.isNaN(parseNumberInputValue(input.value));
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

  function commitBlur(event: FocusEvent) {
    pendingBlurCommit = false;
    sync();
    const parsed = parseNumberInputValue(input.value);
    if (!Number.isNaN(parsed) || hasValueOrEdited)
      options.onChange?.(parsed, event);
  }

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
      if (blurEvent) commitBlur(blurEvent);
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
    Boolean(
      incrementButton?.contains(target) || decrementButton?.contains(target)
    );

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
    notifyStep(input, previousValue);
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
    commitBlur(event);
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
    commitBlur(event);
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

  const form = input.form;
  const resetTargets: EventTarget[] = [];
  // A detached control can join its form without another update.
  if (form || !input.isConnected || input.hasAttribute('form')) {
    resetTargets.push(input.ownerDocument.defaultView ?? input.ownerDocument);
    const local = form ?? input.getRootNode();
    // Reset events stay inside a shadow root.
    if (form || local !== input.getRootNode({ composed: true }))
      resetTargets.push(local);
  }

  const onResetTriggerClick = (event: Event) => {
    if (event === lastResetClickEvent || !(event.target instanceof Element)) {
      return;
    }
    const resetControl = event.target.closest<
      HTMLButtonElement | HTMLInputElement
    >('button, input');
    if (
      !resetControl ||
      resetControl.disabled ||
      resetControl.type !== 'reset' ||
      !resetControl.form ||
      resetControl.form !== input.form
    ) {
      return;
    }
    clearEarlyResetTimer();
    lastResetClickEvent = event;
    earlyResetTimer = setTimeout(applyPendingReset, 0);
  };

  const onFormReset = (event: Event) => {
    if (event.target !== input.form || event === pendingResetEvent) {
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
    if (event.target !== input.form) {
      return;
    }
    flushAcceptedResetOverride();
  };

  const onFormData = (event: Event) => {
    if (event.target !== input.form || !('formData' in event)) {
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

function notifyStep(input: HTMLInputElement, previousValue: string) {
  if (input.value !== previousValue) {
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

type FieldBinding = Pick<
  NumberInputController,
  'stepUp' | 'stepDown' | 'sync' | 'destroy'
> &
  Partial<Pick<NumberInputController, 'setValue'>>;

// A form that reads its own values needs no blur or reset listeners.
export function bindNativeNumberInput(
  input: HTMLInputElement,
  incrementButton: HTMLButtonElement,
  decrementButton: HTMLButtonElement,
  _: Pick<NumberInputControllerOptions, 'onChange'>,
  sync: () => void
): FieldBinding {
  function step(direction: NumberInputStepDirection) {
    const previous = input.value;
    const next = stepNumberInputElement(input, direction, 1, { commit: true });
    if (next !== undefined) {
      sync();
      notifyStep(input, previous);
    }
    return next;
  }
  function click(event: MouseEvent) {
    const button = event.currentTarget as HTMLButtonElement;
    if (event.defaultPrevented || button.matches(':disabled')) return;
    step(button === incrementButton ? 'up' : 'down');
  }

  incrementButton.addEventListener('click', click);
  decrementButton.addEventListener('click', click);
  sync();
  return {
    stepUp: () => step('up'),
    stepDown: () => step('down'),
    sync,
    destroy() {
      incrementButton.removeEventListener('click', click);
      decrementButton.removeEventListener('click', click);
    }
  };
}
