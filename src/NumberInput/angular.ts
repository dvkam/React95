import {
  computed,
  isSignal,
  signal,
  type Signal,
  type WritableSignal
} from '@angular/core';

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
  readonly onReset: (event?: Event) => void;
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

export function createAngularNumberInput(
  options: AngularNumberInputOptions = {}
): AngularNumberInputAdapter {
  const initialValue = normalizeFiniteNumber(options.defaultValue);
  const defaultValue = formatNumberInputValue(initialValue);
  const isControlled = options.value !== undefined;
  let hasValueOrEdited = initialValue !== undefined;
  let pendingBlurCommit = false;
  let pendingBlurInput: HTMLInputElement | null = null;
  const internalValue = signal<number | undefined>(initialValue);
  const draftInputValue = signal<string | null>(null);
  const value = computed<number | undefined>(() =>
    normalizeFiniteNumber(options.value ? options.value() : internalValue())
  );
  const styled = computed(() => Boolean(readInput(options.styled)));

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
    const current = state();
    if (current.buttonsDisabled) {
      return undefined;
    }

    let targetInput = input ?? null;
    if (!targetInput && event?.currentTarget instanceof Element) {
      const root = event.currentTarget.closest('[data-variant]');
      targetInput =
        root?.querySelector<HTMLInputElement>('input[type="number"], input') ??
        null;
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

  const onInput = (event: Event): void => {
    const current = state();
    if (current.disabled || current.readOnly) {
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    if (target.value === '' && target.validity?.badInput) {
      return;
    }
    hasValueOrEdited = true;
    pendingBlurCommit = false;
    pendingBlurInput = null;
    draftInputValue.set(target.value);
    const parsed = parseNumberInputValue(target.value);
    writeValue(Number.isNaN(parsed) ? undefined : parsed);
  };

  const onKeyDown = (
    event: KeyboardEvent,
    input?: HTMLInputElement | null
  ): void => {
    if (!isControlled) {
      return;
    }
    const current = state();
    if (current.disabled || current.readOnly) {
      return;
    }
    const resolvedInput =
      input ?? (event.target instanceof HTMLInputElement ? event.target : null);
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      step('up', 1, event, resolvedInput);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      step('down', 1, event, resolvedInput);
    }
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
    draftInputValue.set(null);

    if (input) {
      const inputEl = input;
      const parsed = parseNumberInputValue(inputEl.value);
      if (!Number.isNaN(parsed) || hasValueOrEdited) {
        options.onChange?.(parsed, event);
      }
      inputEl.value = inputValue();
      return;
    }

    const currentValue = value();
    if (currentValue !== undefined && Number.isFinite(currentValue)) {
      options.onChange?.(currentValue, event);
    }
  };

  const onBlur = (
    event: FocusEvent,
    buttonsContainer?: HTMLElement | null
  ): void => {
    const target = event.target;
    const input = target instanceof HTMLInputElement ? target : null;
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
    if (!pendingBlurCommit) {
      return;
    }
    const resolvedInput = input ?? pendingBlurInput;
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

  const onReset = (event?: Event): void => {
    if (event) {
      queueMicrotask(() => {
        if (event.defaultPrevented) {
          return;
        }
        setValue(options.defaultValue);
      });
      return;
    }
    setValue(options.defaultValue);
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
