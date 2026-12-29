import {
  computed,
  isSignal,
  linkedSignal,
  signal,
  type Signal,
  type WritableSignal
} from '@angular/core';

import { angularControl } from '../common/adapters/angular';
import {
  NUMBER_INPUT_BUTTONS_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  createNumberInputState,
  formatNumberInputValue,
  getNumberInputButtonAttributes as getCoreButtonAttributes,
  getNumberInputFieldAttributes as getCoreFieldAttributes,
  getNumberInputInputAttributes as getCoreInputAttributes,
  getNumberInputRootAttributes as getCoreRootAttributes,
  parseNumberInputValue,
  stepNumberInputElement,
  stepNumberValue,
  type NumberInputButtonAttributes,
  type NumberInputClassOptions,
  type NumberInputConstraints,
  type NumberInputFieldAttributes,
  type NumberInputInputAttributes,
  type NumberInputRootAttributes,
  type NumberInputState,
  type NumberInputStateOptions,
  type NumberInputStep,
  type NumberInputStepDirection,
  type NumberInputVariant
} from './core';
import { mountClientNumberInput, mountNumberInput } from './dom';
import { observeNumberInputResetReads } from './resetRead';
import { numberInputStepKey } from './step';

export type AngularNumberInputInput<T> = T | Signal<T>;

export type AngularNumberInputOptions = {
  readonly value?:
    | Signal<number | undefined>
    | WritableSignal<number | undefined>;
  readonly defaultValue?: number | undefined;
  readonly min?: AngularNumberInputInput<number | undefined>;
  readonly max?: AngularNumberInputInput<number | undefined>;
  readonly step?: AngularNumberInputInput<NumberInputStep | undefined>;
  readonly stepBase?: AngularNumberInputInput<number | undefined>;
  readonly disabled?: AngularNumberInputInput<boolean | undefined>;
  readonly readOnly?: AngularNumberInputInput<boolean | undefined>;
  readonly variant?: AngularNumberInputInput<NumberInputVariant | undefined>;
  readonly id?: AngularNumberInputInput<string | undefined>;
  readonly name?: AngularNumberInputInput<string | undefined>;
  readonly ariaLabel?: AngularNumberInputInput<string | undefined>;
  readonly ariaLabelledBy?: AngularNumberInputInput<string | undefined>;
  readonly ariaDescribedBy?: AngularNumberInputInput<string | undefined>;
  readonly incrementLabel?: AngularNumberInputInput<string | undefined>;
  readonly decrementLabel?: AngularNumberInputInput<string | undefined>;
  readonly styled?: AngularNumberInputInput<boolean | undefined>;
  readonly onChange?: ((value: number, event?: Event) => void) | undefined;
};

export type AngularNumberInputAdapter = {
  readonly defaultValue: string;
  readonly value: Signal<number | undefined>;
  readonly inputValue: Signal<string>;
  readonly state: Signal<NumberInputState>;
  readonly rootAttrs: Signal<NumberInputRootAttributes>;
  readonly fieldAttrs: Signal<NumberInputFieldAttributes>;
  readonly inputAttrs: Signal<NumberInputInputAttributes>;
  readonly buttonsClass: Signal<string | undefined>;
  readonly incrementButtonAttrs: Signal<NumberInputButtonAttributes>;
  readonly decrementButtonAttrs: Signal<NumberInputButtonAttributes>;
  readonly getRootAttributes: (
    options?: NumberInputClassOptions
  ) => NumberInputRootAttributes;
  readonly getFieldAttributes: (
    options?: NumberInputClassOptions
  ) => NumberInputFieldAttributes;
  readonly getInputAttributes: (
    options?: NumberInputClassOptions
  ) => NumberInputInputAttributes;
  readonly getButtonAttributes: (
    direction: NumberInputStepDirection,
    options?: NumberInputClassOptions
  ) => NumberInputButtonAttributes;
  readonly setValue: (nextValue: number | undefined) => void;
  readonly step: (
    direction: NumberInputStepDirection,
    count?: number,
    event?: Event,
    input?: HTMLInputElement | null
  ) => number | undefined;
  readonly stepUp: (
    count?: number,
    input?: HTMLInputElement | null
  ) => number | undefined;
  readonly stepDown: (
    count?: number,
    input?: HTMLInputElement | null
  ) => number | undefined;
  readonly onFocus: (
    event: FocusEvent,
    input?: HTMLInputElement | null
  ) => void;
  readonly onInput: (event: Event) => void;
  readonly onKeyDown: (
    event: KeyboardEvent,
    input?: HTMLInputElement | null
  ) => void;
  readonly onBlur: (
    event: FocusEvent,
    buttonsContainer?: HTMLElement | null
  ) => void;
  readonly onButtonBlur: (
    event: FocusEvent,
    input?: HTMLInputElement | null,
    buttonsContainer?: HTMLElement | null
  ) => void;
  readonly onIncrementClick: (
    event?: Event,
    input?: HTMLInputElement | null
  ) => number | undefined;
  readonly onDecrementClick: (
    event?: Event,
    input?: HTMLInputElement | null
  ) => number | undefined;
  readonly onReset: (event?: Event, input?: HTMLInputElement | null) => void;
};

function readInput<T>(input: AngularNumberInputInput<T>): T {
  return isSignal(input) ? input() : input;
}

function isWritableSignal<T>(
  candidate: Signal<T>
): candidate is WritableSignal<T> {
  return typeof (candidate as { readonly set?: unknown }).set === 'function';
}

function normalizeFiniteNumber(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value)) {
    return undefined;
  }
  return Object.is(value, -0) ? 0 : value;
}

const activeResetEvents = new WeakMap<HTMLFormElement, Event>();
const trackedResetRoots = new WeakSet<EventTarget>();

const trackResetRoot = (root: EventTarget | null | undefined): void => {
  if (!root || trackedResetRoots.has(root)) {
    return;
  }
  trackedResetRoots.add(root);
  root.addEventListener(
    'reset',
    event => {
      if (event.target instanceof HTMLFormElement) {
        activeResetEvents.set(event.target, event);
      }
    },
    true
  );
};

const trackResetForForm = (form: HTMLFormElement | null | undefined): void => {
  if (!form) {
    return;
  }
  const root = form.getRootNode();
  if (root === form.ownerDocument) {
    trackResetRoot(form.ownerDocument.defaultView ?? root);
    return;
  }
  trackResetRoot(root);
};

const isEventUndecided = (event: Event | null | undefined): event is Event => {
  if (!event) {
    return false;
  }
  return event.eventPhase !== 0 && !event.defaultPrevented;
};

export function createAngularNumberInput(
  options: AngularNumberInputOptions = {}
): AngularNumberInputAdapter {
  if (typeof window !== 'undefined') {
    trackResetRoot(window);
  }
  const initialValue = normalizeFiniteNumber(options.defaultValue);
  const defaultValue = formatNumberInputValue(initialValue);
  const isControlled = options.value !== undefined;
  let hasValueOrEdited =
    options.value !== undefined
      ? normalizeFiniteNumber(options.value()) !== undefined
      : initialValue !== undefined;
  let pendingBlurCommit = false;
  let pendingBlurInput: HTMLInputElement | null = null;
  let lastInput: HTMLInputElement | null = null;
  const rememberInput = (input: HTMLInputElement | null | undefined): void => {
    if (!input) {
      return;
    }
    lastInput = input;
    trackResetForForm(input.form);
  };
  let pendingResetEvent: Event | null = null;
  let valueAtReset: number | undefined;
  let stopObserving: (() => void) | undefined;
  let pendingResetInput: HTMLInputElement | null = null;
  let pendingResetTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingResetBlur: {
    event: FocusEvent;
    input: HTMLInputElement | null;
  } | null = null;

  const cancelPendingReset = (): void => {
    stopObserving?.();
    stopObserving = undefined;
    if (pendingResetTimer !== null) {
      clearTimeout(pendingResetTimer);
      pendingResetTimer = null;
    }
    pendingResetEvent = null;
    pendingResetInput = null;
    pendingResetBlur = null;
  };
  const internalValue = signal<number | undefined>(initialValue);
  const value = computed<number | undefined>(() =>
    normalizeFiniteNumber(options.value ? options.value() : internalValue())
  );
  const draftInputValue = linkedSignal<number | undefined, string | null>({
    source: value,
    computation: () => null
  });
  const styled = computed(() => readInput(options.styled) ?? true);

  const state = computed<NumberInputState>(() =>
    createNumberInputState({
      value: value(),
      min: readInput(options.min),
      max: readInput(options.max),
      step: readInput(options.step),
      stepBase: readInput(options.stepBase),
      disabled: readInput(options.disabled),
      readOnly: readInput(options.readOnly),
      variant: readInput(options.variant),
      id: readInput(options.id),
      name: readInput(options.name),
      ariaLabel: readInput(options.ariaLabel),
      ariaLabelledBy: readInput(options.ariaLabelledBy),
      ariaDescribedBy: readInput(options.ariaDescribedBy),
      incrementLabel: readInput(options.incrementLabel),
      decrementLabel: readInput(options.decrementLabel)
    })
  );

  const inputValue = computed(() => draftInputValue() ?? state().inputValue);

  const mergeClassOptions = (
    override?: NumberInputClassOptions
  ): NumberInputClassOptions => ({
    ...override,
    styled: override?.styled ?? styled()
  });

  const rootAttrs = computed(() =>
    getCoreRootAttributes(state(), { styled: styled() })
  );
  const fieldAttrs = computed(() =>
    getCoreFieldAttributes({ styled: styled() })
  );
  const inputAttrs = computed(() => {
    const attrs = getCoreInputAttributes(state(), { styled: styled() });
    const draft = draftInputValue();
    return draft === null ? attrs : { ...attrs, value: draft };
  });
  const buttonsClass = computed(() =>
    styled() ? NUMBER_INPUT_BUTTONS_CLASS_NAME : undefined
  );
  const incrementButtonAttrs = computed(() =>
    getCoreButtonAttributes(state(), 'up', { styled: styled() })
  );
  const decrementButtonAttrs = computed(() =>
    getCoreButtonAttributes(state(), 'down', { styled: styled() })
  );

  const getRootAttributes = (
    classOptions?: NumberInputClassOptions
  ): NumberInputRootAttributes =>
    getCoreRootAttributes(state(), mergeClassOptions(classOptions));

  const getFieldAttributes = (
    classOptions?: NumberInputClassOptions
  ): NumberInputFieldAttributes =>
    getCoreFieldAttributes(mergeClassOptions(classOptions));

  const getInputAttributes = (
    classOptions?: NumberInputClassOptions
  ): NumberInputInputAttributes => {
    const attrs = getCoreInputAttributes(
      state(),
      mergeClassOptions(classOptions)
    );
    const draft = draftInputValue();
    return draft === null ? attrs : { ...attrs, value: draft };
  };

  const getButtonAttributes = (
    direction: NumberInputStepDirection,
    classOptions?: NumberInputClassOptions
  ): NumberInputButtonAttributes =>
    getCoreButtonAttributes(
      state(),
      direction,
      mergeClassOptions(classOptions)
    );

  const writeValue = (nextValue: number | undefined): void => {
    const normalized = normalizeFiniteNumber(nextValue);
    if (options.value) {
      if (isWritableSignal(options.value)) {
        options.value.set(normalized);
      }
    } else {
      internalValue.set(normalized);
    }
  };

  const setValue = (nextValue: number | undefined): void => {
    cancelPendingReset();
    hasValueOrEdited = nextValue !== undefined && !Number.isNaN(nextValue);
    pendingBlurCommit = false;
    pendingBlurInput = null;
    draftInputValue.set(null);
    writeValue(nextValue);
  };

  const step = (
    direction: NumberInputStepDirection,
    count = 1,
    event?: Event,
    input?: HTMLInputElement | null
  ): number | undefined => {
    let targetInput = input ?? null;
    if (!targetInput && event?.currentTarget instanceof Element) {
      const root = event.currentTarget.closest('[data-variant]');
      targetInput =
        root?.querySelector<HTMLInputElement>('input[type="number"], input') ??
        null;
    }

    rememberInput(targetInput);

    if (pendingResetEvent?.eventPhase === 0) {
      flushPendingReset(targetInput);
    }

    const current = state();
    if (current.buttonsDisabled) {
      return undefined;
    }

    const nextValue = targetInput
      ? stepNumberInputElement(targetInput, direction, count)
      : stepNumberValue(
          current.value,
          direction,
          {
            min: current.min,
            max: current.max,
            step: current.step,
            stepBase: readInput(options.stepBase)
          },
          count
        );

    if (nextValue === undefined) {
      return undefined;
    }

    cancelPendingReset();
    pendingBlurCommit = false;
    pendingBlurInput = null;
    draftInputValue.set(null);
    writeValue(nextValue);
    options.onChange?.(nextValue, event);
    return nextValue;
  };

  const stepUp = (
    count = 1,
    input?: HTMLInputElement | null
  ): number | undefined => step('up', count, undefined, input);

  const stepDown = (
    count = 1,
    input?: HTMLInputElement | null
  ): number | undefined => step('down', count, undefined, input);

  const onFocus = (
    event: FocusEvent,
    input?: HTMLInputElement | null
  ): void => {
    const resolvedInput =
      input ?? (event.target instanceof HTMLInputElement ? event.target : null);
    if (resolvedInput) {
      rememberInput(resolvedInput);
      return;
    }
    if (event.target instanceof HTMLButtonElement) {
      trackResetForForm(event.target.form);
    }
  };

  const onInput = (event: Event): void => {
    const current = state();
    if (current.disabled || current.readOnly) {
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    rememberInput(target);
    if (target.value === '' && target.validity.badInput) {
      return;
    }
    cancelPendingReset();
    hasValueOrEdited = true;
    pendingBlurCommit = false;
    pendingBlurInput = null;
    const parsed = parseNumberInputValue(target.value);
    writeValue(Number.isNaN(parsed) ? undefined : parsed);
    draftInputValue();
    draftInputValue.set(target.value);
  };

  const onKeyDown = (
    event: KeyboardEvent,
    input?: HTMLInputElement | null
  ): void => {
    const current = state();
    if (event.isComposing || current.disabled || current.readOnly) return;
    const direction = numberInputStepKey(event, current.step, isControlled);
    if (!direction) return;
    const resolvedInput =
      input ?? (event.target instanceof HTMLInputElement ? event.target : null);
    rememberInput(resolvedInput);
    step(direction, 1, event, resolvedInput);
  };

  const isSpinButtonTarget = (
    related: EventTarget | null,
    sourceTarget: EventTarget | null,
    buttonsContainer?: HTMLElement | null
  ): boolean => {
    if (!(related instanceof Node)) {
      return false;
    }
    if (buttonsContainer?.contains(related)) {
      return true;
    }
    if (!buttonsContainer && related instanceof Element) {
      const actionButton = related.closest('[data-number-input-action]');
      if (actionButton) {
        const root =
          sourceTarget instanceof Element
            ? sourceTarget.closest('[data-variant]')
            : null;
        if (!root || root.contains(actionButton)) {
          return true;
        }
      }
    }
    return false;
  };

  const commitBlur = (
    event: FocusEvent,
    input: HTMLInputElement | null
  ): void => {
    pendingBlurCommit = false;
    pendingBlurInput = null;
    const draft = draftInputValue();
    const currentValue = value();
    draftInputValue.set(null);

    if (input) {
      const inputEl = input;
      if (isControlled && draft === null && !inputEl.validity.badInput) {
        const parsedDom = parseNumberInputValue(inputEl.value);
        const normalizedDom = Number.isNaN(parsedDom) ? undefined : parsedDom;
        if (!Object.is(normalizedDom, currentValue)) {
          inputEl.value = inputValue();
        }
      }
      const parsed = parseNumberInputValue(inputEl.value);
      if (!Number.isNaN(parsed) || hasValueOrEdited) {
        options.onChange?.(parsed, event);
      }
      inputEl.value = inputValue();
      return;
    }

    if (currentValue !== undefined && Number.isFinite(currentValue)) {
      options.onChange?.(currentValue, event);
    }
  };

  const resolveResetInput = (
    event?: Event,
    explicitInput?: HTMLInputElement | null
  ): HTMLInputElement | null => {
    const form = event?.target instanceof HTMLFormElement ? event.target : null;
    if (explicitInput) {
      return !form || explicitInput.form === form ? explicitInput : null;
    }
    if (!form) {
      return lastInput;
    }
    if (lastInput?.form === form) {
      return lastInput;
    }
    const current = state();
    const inputs: HTMLInputElement[] = [];
    for (const element of Array.from(form.elements)) {
      if (element instanceof HTMLInputElement) {
        inputs.push(element);
      }
    }
    if (current.id) {
      return inputs.find(el => el.id === current.id) ?? null;
    }
    if (current.name) {
      const byName = inputs.filter(el => el.name === current.name);
      return byName.length === 1 ? (byName[0] ?? null) : null;
    }
    return null;
  };

  const applyReset = (input: HTMLInputElement | null): void => {
    pendingBlurCommit = false;
    pendingBlurInput = null;
    draftInputValue.set(null);

    if (isControlled) {
      hasValueOrEdited = value() !== undefined;
    } else {
      setValue(options.defaultValue);
    }

    if (input) {
      const inputEl = input;
      inputEl.value = inputValue();
    }
  };

  const armPendingReset = (
    event: Event,
    input?: HTMLInputElement | null
  ): void => {
    if (pendingResetEvent === event) {
      if (input) {
        pendingResetInput = input;
      }
      return;
    }
    // A canceled reset still keeps a new value supplied by the parent.
    if (pendingResetEvent?.eventPhase === Event.NONE) {
      if (pendingResetEvent.defaultPrevented) {
        const previousInput = pendingResetInput;
        const blur = pendingResetBlur;
        cancelPendingReset();
        if (previousInput && isControlled && value() !== valueAtReset) {
          applyReset(previousInput);
        } else {
          pendingResetBlur = blur;
        }
      } else {
        flushPendingReset();
      }
    }
    if (event.defaultPrevented) {
      return;
    }
    pendingResetEvent = event;
    // A shadow root can clear event.target after dispatch, before the timer.
    pendingResetInput = resolveResetInput(event, input);
    if (pendingResetInput && isControlled) {
      valueAtReset = value();
      stopObserving = observeNumberInputResetReads(pendingResetInput, () => {
        if (event.eventPhase !== Event.NONE) return undefined;
        const current = value();
        if (event.defaultPrevented && current === valueAtReset)
          return undefined;
        return formatNumberInputValue(current);
      });
    }
    pendingResetTimer = setTimeout(() => {
      if (pendingResetEvent !== event) {
        return;
      }
      const resetInput = pendingResetInput;
      const deferredBlur = pendingResetBlur;
      cancelPendingReset();
      if (event.defaultPrevented) {
        if (deferredBlur) {
          commitBlur(deferredBlur.event, deferredBlur.input);
        }
        return;
      }
      applyReset(resolveResetInput(event, resetInput));
    }, 0);
  };

  const getActiveUndecidedReset = (
    input?: HTMLInputElement | null
  ): Event | null => {
    if (isEventUndecided(pendingResetEvent)) {
      return pendingResetEvent;
    }
    const form = input?.form ?? lastInput?.form ?? null;
    if (!form) {
      return null;
    }
    const activeEvent = activeResetEvents.get(form);
    return isEventUndecided(activeEvent) ? activeEvent : null;
  };

  const flushPendingReset = (input?: HTMLInputElement | null): boolean => {
    if (!pendingResetEvent) {
      return false;
    }
    if (pendingResetEvent.eventPhase !== 0) {
      return !pendingResetEvent.defaultPrevented;
    }
    const resetEvent = pendingResetEvent;
    const resetInput = input ?? pendingResetInput;
    const deferredBlur = pendingResetBlur;
    cancelPendingReset();
    if (resetEvent.defaultPrevented) {
      if (deferredBlur) {
        commitBlur(deferredBlur.event, deferredBlur.input);
      }
      return false;
    }
    applyReset(resolveResetInput(resetEvent, resetInput));
    return true;
  };

  const onBlur = (
    event: FocusEvent,
    buttonsContainer?: HTMLElement | null
  ): void => {
    const target = event.target;
    const input = target instanceof HTMLInputElement ? target : null;
    rememberInput(input);
    const activeReset = getActiveUndecidedReset(input);
    if (activeReset) {
      armPendingReset(activeReset, input);
      if (isSpinButtonTarget(event.relatedTarget, target, buttonsContainer)) {
        pendingBlurCommit = true;
        pendingBlurInput = input;
        return;
      }
      pendingBlurCommit = false;
      pendingBlurInput = null;
      pendingResetBlur = { event, input };
      return;
    }
    if (flushPendingReset(input)) {
      return;
    }
    if (isSpinButtonTarget(event.relatedTarget, target, buttonsContainer)) {
      pendingBlurCommit = true;
      pendingBlurInput = input;
      return;
    }

    commitBlur(event, input);
  };

  const onButtonBlur = (
    event: FocusEvent,
    input?: HTMLInputElement | null,
    buttonsContainer?: HTMLElement | null
  ): void => {
    const resolvedInput = input ?? pendingBlurInput;
    rememberInput(resolvedInput);
    const activeReset = getActiveUndecidedReset(resolvedInput);
    if (activeReset) {
      armPendingReset(activeReset, resolvedInput);
      if (!pendingBlurCommit) {
        return;
      }
      const related = event.relatedTarget;
      if (related && resolvedInput && related === resolvedInput) {
        pendingBlurCommit = false;
        pendingBlurInput = null;
        return;
      }
      if (isSpinButtonTarget(related, event.target, buttonsContainer)) {
        return;
      }
      pendingBlurCommit = false;
      pendingBlurInput = null;
      pendingResetBlur = { event, input: resolvedInput };
      return;
    }
    if (flushPendingReset(resolvedInput)) {
      return;
    }
    if (!pendingBlurCommit) {
      return;
    }
    const related = event.relatedTarget;
    if (related && resolvedInput && related === resolvedInput) {
      pendingBlurCommit = false;
      pendingBlurInput = null;
      return;
    }
    if (isSpinButtonTarget(related, event.target, buttonsContainer)) {
      return;
    }
    commitBlur(event, resolvedInput);
  };

  const onIncrementClick = (
    event?: Event,
    input?: HTMLInputElement | null
  ): number | undefined => step('up', 1, event, input);

  const onDecrementClick = (
    event?: Event,
    input?: HTMLInputElement | null
  ): number | undefined => step('down', 1, event, input);

  const onReset = (event?: Event, input?: HTMLInputElement | null): void => {
    rememberInput(input);
    if (event?.target instanceof HTMLFormElement) {
      trackResetForForm(event.target);
    }
    if (event) {
      armPendingReset(event, input);
      return;
    }
    cancelPendingReset();
    applyReset(resolveResetInput(undefined, input));
  };

  return {
    defaultValue,
    value,
    inputValue,
    state,
    rootAttrs,
    fieldAttrs,
    inputAttrs,
    buttonsClass,
    incrementButtonAttrs,
    decrementButtonAttrs,
    getRootAttributes,
    getFieldAttributes,
    getInputAttributes,
    getButtonAttributes,
    setValue,
    step,
    stepUp,
    stepDown,
    onFocus,
    onInput,
    onKeyDown,
    onBlur,
    onButtonBlur,
    onIncrementClick,
    onDecrementClick,
    onReset
  };
}

export {
  NUMBER_INPUT_CLASS_NAMES,
  formatNumberInputValue,
  parseNumberInputValue,
  stepNumberInputElement,
  stepNumberValue,
  type NumberInputButtonAttributes,
  type NumberInputClassOptions,
  type NumberInputConstraints,
  type NumberInputFieldAttributes,
  type NumberInputInputAttributes,
  type NumberInputRootAttributes,
  type NumberInputState,
  type NumberInputStateOptions,
  type NumberInputStep,
  type NumberInputStepDirection,
  type NumberInputVariant
};

export type { ClientNumberInputOptions, NumberInputOptions } from './dom';
export const connectNumberInput =
  /* @__PURE__ */ angularControl(mountNumberInput);

export const connectClientNumberInput = /* @__PURE__ */ angularControl(
  mountClientNumberInput
);
