import {
  createMemo,
  createSignal,
  flush,
  getOwner,
  onCleanup,
  type Accessor
} from 'solid-js';

import { solidControl } from '../common/adapters/solid';
import { resetRoot } from '../common/observeReset';
import {
  NUMBER_INPUT_BUTTONS_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  NUMBER_INPUT_ICON_CLASS_NAME,
  NUMBER_INPUT_ICON_DOWN_CLASS_NAME,
  NUMBER_INPUT_ICON_UP_CLASS_NAME,
  createNumberInputState,
  formatNumberInputValue,
  getNumberInputButtonAttributes,
  getNumberInputFieldAttributes,
  getNumberInputInputAttributes,
  getNumberInputRootAttributes,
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

export type MaybeAccessor<T> = T | Accessor<T>;

export type CreateNumberInputOptions = {
  readonly value?: MaybeAccessor<number | undefined>;
  readonly defaultValue?: number | undefined;
  readonly min?: MaybeAccessor<number | undefined>;
  readonly max?: MaybeAccessor<number | undefined>;
  readonly step?: MaybeAccessor<NumberInputStep | undefined>;
  readonly disabled?: MaybeAccessor<boolean | undefined>;
  readonly readOnly?: MaybeAccessor<boolean | undefined>;
  readonly variant?: MaybeAccessor<NumberInputVariant | undefined>;
  readonly id?: MaybeAccessor<string | undefined>;
  readonly name?: MaybeAccessor<string | undefined>;
  readonly ariaLabel?: MaybeAccessor<string | undefined>;
  readonly ariaLabelledBy?: MaybeAccessor<string | undefined>;
  readonly ariaDescribedBy?: MaybeAccessor<string | undefined>;
  readonly incrementLabel?: MaybeAccessor<string | undefined>;
  readonly decrementLabel?: MaybeAccessor<string | undefined>;
  readonly styled?: MaybeAccessor<boolean | undefined>;
  readonly onChange?: (value: number, event?: Event) => void;
};

export type SolidNumberInputInputPropsOptions = NumberInputClassOptions & {
  readonly ref?: (element: HTMLInputElement) => void;
  readonly onInput?: (event: InputEvent) => void;
  readonly onKeyDown?: (event: KeyboardEvent) => void;
  readonly onBlur?: (event: FocusEvent) => void;
};

export type SolidNumberInputInputProps = NumberInputInputAttributes & {
  readonly ref: (element: HTMLInputElement) => void;
  readonly onInput: (event: InputEvent) => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onBlur: (event: FocusEvent) => void;
};

export type SolidNumberInputButtonsPropsOptions = NumberInputClassOptions & {
  readonly ref?: (element: HTMLDivElement) => void;
};

export type SolidNumberInputButtonsProps = {
  readonly class?: string;
  readonly ref: (element: HTMLDivElement) => void;
};

export type SolidNumberInputButtonPropsOptions = NumberInputClassOptions & {
  readonly ref?: (element: HTMLButtonElement) => void;
  readonly onClick?: (event: MouseEvent) => void;
};

export type SolidNumberInputButtonProps = NumberInputButtonAttributes & {
  readonly ref: (element: HTMLButtonElement) => void;
  readonly onClick: (event: MouseEvent) => void;
};

export type SolidNumberInputIconProps = {
  readonly 'aria-hidden': 'true';
  readonly class?: string;
};

export type SolidNumberInputAdapter = {
  readonly value: Accessor<number | undefined>;
  readonly inputValue: Accessor<string>;
  readonly state: Accessor<NumberInputState>;
  readonly disabled: Accessor<boolean>;
  readonly readOnly: Accessor<boolean>;
  readonly buttonsDisabled: Accessor<boolean>;
  readonly variant: Accessor<NumberInputVariant>;
  readonly setValue: (nextValue: number | undefined, event?: Event) => void;
  readonly stepUp: (count?: number, event?: Event) => number | undefined;
  readonly stepDown: (count?: number, event?: Event) => number | undefined;
  readonly getRootProps: (
    options?: NumberInputClassOptions
  ) => NumberInputRootAttributes;
  readonly getFieldProps: (
    options?: NumberInputClassOptions
  ) => NumberInputFieldAttributes;
  readonly getInputProps: (
    options?: SolidNumberInputInputPropsOptions
  ) => SolidNumberInputInputProps;
  readonly getButtonsProps: (
    options?: SolidNumberInputButtonsPropsOptions
  ) => SolidNumberInputButtonsProps;
  readonly getIncrementButtonProps: (
    options?: SolidNumberInputButtonPropsOptions
  ) => SolidNumberInputButtonProps;
  readonly getDecrementButtonProps: (
    options?: SolidNumberInputButtonPropsOptions
  ) => SolidNumberInputButtonProps;
  readonly getIconProps: (
    direction: NumberInputStepDirection,
    options?: NumberInputClassOptions
  ) => SolidNumberInputIconProps;
};

function readValue<T>(input: MaybeAccessor<T>): T {
  return typeof input === 'function' ? (input as Accessor<T>)() : input;
}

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

export function createNumberInput(
  options: CreateNumberInputOptions = {}
): SolidNumberInputAdapter {
  const isControlled = options.value !== undefined;
  const [internalValue, setInternalValue] = createSignal<{
    readonly current: number | undefined;
  }>({ current: options.defaultValue });

  const rawValue: Accessor<number | undefined> = createMemo(() =>
    isControlled ? readValue(options.value) : internalValue().current
  );

  const isStyled: Accessor<boolean> = createMemo(
    () => readValue(options.styled) ?? true
  );

  const state: Accessor<NumberInputState> = createMemo(() =>
    createNumberInputState({
      value: rawValue(),
      min: readValue(options.min),
      max: readValue(options.max),
      step: readValue(options.step),
      disabled: readValue(options.disabled),
      readOnly: readValue(options.readOnly),
      variant: readValue(options.variant),
      id: readValue(options.id),
      name: readValue(options.name),
      ariaLabel: readValue(options.ariaLabel),
      ariaLabelledBy: readValue(options.ariaLabelledBy),
      ariaDescribedBy: readValue(options.ariaDescribedBy),
      incrementLabel: readValue(options.incrementLabel),
      decrementLabel: readValue(options.decrementLabel)
    })
  );

  const value = createMemo(() => state().value);
  const inputValue = createMemo(() => state().inputValue);
  const disabled = createMemo(() => state().disabled);
  const readOnly = createMemo(() => state().readOnly);
  const buttonsDisabled = createMemo(() => state().buttonsDisabled);
  const variant = createMemo(() => state().variant);

  let inputEl: HTMLInputElement | null = null;
  let buttonsEl: HTMLDivElement | null = null;
  let incrementButtonEl: HTMLButtonElement | null = null;
  let decrementButtonEl: HTMLButtonElement | null = null;
  let boundForm: HTMLFormElement | null = null;
  let boundFormRoot: Node | null = null;
  let boundFormDocument: Document | null = null;
  let disposed = false;
  let pendingResetTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingResetEvent: Event | null = null;
  let stopObserving: (() => void) | undefined;
  let pendingDeferredBlurEvent: FocusEvent | null = null;
  let hasValueOrEdited =
    options.defaultValue !== undefined || rawValue() !== undefined;

  const cancelPendingReset = () => {
    stopObserving?.();
    stopObserving = undefined;
    if (pendingResetTimer !== null) {
      clearTimeout(pendingResetTimer);
      pendingResetTimer = null;
    }
    pendingResetEvent = null;
    pendingDeferredBlurEvent = null;
  };

  const commitBlurValue = (event: FocusEvent) => {
    flush();
    const currentValue = value();
    if (currentValue !== undefined) {
      options.onChange?.(currentValue, event);
    } else if (hasValueOrEdited) {
      options.onChange?.(Number.NaN, event);
    }
  };

  const flushPendingReset = (deliverDeferredBlur = false): boolean => {
    const resetEvent = pendingResetEvent;
    if (!resetEvent) {
      return false;
    }
    if (resetEvent.eventPhase !== 0) {
      return !resetEvent.defaultPrevented;
    }
    const deferredBlur = pendingDeferredBlurEvent;
    cancelPendingReset();
    if (disposed || !inputEl) {
      return false;
    }
    if (resetEvent.defaultPrevented) {
      if (deliverDeferredBlur && deferredBlur) {
        commitBlurValue(deferredBlur);
      }
      return false;
    }
    if (isControlled) {
      flush();
      const controlledValue = state().value;
      hasValueOrEdited = controlledValue !== undefined;
      const controlledText = formatNumberInputValue(controlledValue);
      if (inputEl.value !== controlledText) {
        inputEl.value = controlledText;
      }
      return true;
    }
    if (options.defaultValue !== undefined) {
      hasValueOrEdited = true;
      const expectedText = formatNumberInputValue(options.defaultValue);
      if (inputEl.value !== expectedText) {
        inputEl.value = expectedText;
      }
      setInternalValue({ current: options.defaultValue });
      flush();
      return true;
    }
    const parsed = parseNumberInputValue(inputEl.value);
    const next = Number.isNaN(parsed) ? undefined : parsed;
    hasValueOrEdited = next !== undefined;
    setInternalValue({ current: next });
    flush();
    return true;
  };

  const onFormReset = (event: Event) => {
    const input = inputEl;
    if (event.target !== input?.form || pendingResetEvent === event) {
      return;
    }
    flushPendingReset();
    if (input !== inputEl) return;
    pendingResetEvent = event;
    if (isControlled) {
      const previous = value();
      stopObserving = observeNumberInputResetReads(input, () => {
        if (event.eventPhase !== Event.NONE) return undefined;
        flush();
        const current = value();
        if (event.defaultPrevented && current === previous) return undefined;
        return formatNumberInputValue(current);
      });
    }
    pendingResetTimer = setTimeout(() => {
      flushPendingReset(true);
    }, 0);
  };

  const detachFormReset = () => {
    boundForm?.removeEventListener('reset', onFormReset, true);
    boundFormRoot?.removeEventListener('reset', onFormReset, true);
    boundFormDocument?.removeEventListener('reset', onFormReset, true);
    boundForm = null;
    boundFormRoot = null;
    boundFormDocument = null;
  };

  const hasOwner = Boolean(getOwner());

  const syncFormBinding = (expectedInput: HTMLInputElement | null) => {
    if (disposed || !expectedInput || inputEl !== expectedInput) {
      return;
    }
    const nextForm = expectedInput.form;
    // Solid can bind a template ref before the host joins its form.
    const liveDoc = expectedInput.isConnected
      ? expectedInput.ownerDocument
      : typeof document !== 'undefined'
        ? document
        : expectedInput.ownerDocument;
    const nextRoot = hasOwner ? resetRoot(expectedInput) : null;
    const targetRoot =
      nextRoot !== nextForm && nextRoot !== liveDoc ? nextRoot : null;
    const targetDoc = hasOwner ? liveDoc : null;
    if (
      nextForm !== boundForm ||
      targetRoot !== boundFormRoot ||
      targetDoc !== boundFormDocument
    ) {
      detachFormReset();
      boundForm = nextForm;
      boundFormRoot = targetRoot;
      boundFormDocument = targetDoc;
      boundForm?.addEventListener('reset', onFormReset, true);
      boundFormRoot?.addEventListener('reset', onFormReset, true);
      boundFormDocument?.addEventListener('reset', onFormReset, true);
    }
  };

  const bindInputElement = (element: HTMLInputElement) => {
    if (element !== inputEl) {
      detachFormReset();
      inputEl = element;
      if (
        !isControlled &&
        options.defaultValue !== undefined &&
        !element.hasAttribute('value')
      ) {
        const target = element;
        target.defaultValue = formatNumberInputValue(options.defaultValue);
      }
      syncFormBinding(element);
      if (!element.form || !element.isConnected) {
        queueMicrotask(() => {
          syncFormBinding(element);
        });
      }
    } else {
      syncFormBinding(element);
    }
  };

  if (hasOwner) {
    onCleanup(() => {
      disposed = true;
      cancelPendingReset();
      detachFormReset();
      inputEl = null;
      buttonsEl = null;
      incrementButtonEl = null;
      decrementButtonEl = null;
    });
  }

  const setValue = (nextValue: number | undefined, event?: Event): void => {
    cancelPendingReset();
    const normalized =
      nextValue !== undefined && Number.isFinite(nextValue)
        ? Object.is(nextValue, -0)
          ? 0
          : nextValue
        : undefined;
    hasValueOrEdited = normalized !== undefined;
    if (!isControlled) {
      setInternalValue({ current: normalized });
    }
    options.onChange?.(normalized ?? Number.NaN, event);
  };

  const performStep = (
    direction: NumberInputStepDirection,
    count = 1,
    event?: Event
  ): number | undefined => {
    flushPendingReset(false);
    const currentState = state();
    if (currentState.disabled || currentState.readOnly) {
      return undefined;
    }

    const nextValue = inputEl
      ? stepNumberInputElement(inputEl, direction, count)
      : stepNumberValue(
          currentState.value,
          direction,
          {
            min: currentState.min,
            max: currentState.max,
            step: currentState.step
          },
          count
        );

    if (nextValue === undefined) {
      return undefined;
    }

    cancelPendingReset();
    hasValueOrEdited = true;
    if (!isControlled) {
      setInternalValue({ current: nextValue });
    }
    options.onChange?.(nextValue, event);
    return nextValue;
  };

  const stepUp = (count = 1, event?: Event): number | undefined =>
    performStep('up', count, event);

  const stepDown = (count = 1, event?: Event): number | undefined =>
    performStep('down', count, event);

  const getRootProps = (
    propsOptions?: NumberInputClassOptions
  ): NumberInputRootAttributes => {
    const styled = propsOptions?.styled ?? isStyled();
    return getNumberInputRootAttributes(state(), { ...propsOptions, styled });
  };

  const getFieldProps = (
    propsOptions?: NumberInputClassOptions
  ): NumberInputFieldAttributes => {
    const styled = propsOptions?.styled ?? isStyled();
    return getNumberInputFieldAttributes({ ...propsOptions, styled });
  };

  const getInputProps = (
    propsOptions?: SolidNumberInputInputPropsOptions
  ): SolidNumberInputInputProps => {
    const styled = propsOptions?.styled ?? isStyled();
    return {
      ...getNumberInputInputAttributes(state(), { ...propsOptions, styled }),
      ref: (element: HTMLInputElement) => {
        bindInputElement(element);
        propsOptions?.ref?.(element);
      },
      onInput: (event: InputEvent) => {
        if (disposed) {
          return;
        }
        propsOptions?.onInput?.(event);
        if (state().disabled || state().readOnly) {
          return;
        }
        const target =
          event.currentTarget instanceof HTMLInputElement
            ? event.currentTarget
            : event.target instanceof HTMLInputElement
              ? event.target
              : inputEl;
        if (!target) {
          return;
        }
        if (target.value === '' && target.validity.badInput) {
          return;
        }
        cancelPendingReset();
        hasValueOrEdited = true;
        const parsed = parseNumberInputValue(target.value);
        const nextValue = Number.isNaN(parsed) ? undefined : parsed;
        if (!isControlled) {
          setInternalValue({ current: nextValue });
        }
        options.onChange?.(parsed, event);
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (disposed) {
          return;
        }
        propsOptions?.onKeyDown?.(event);
        const current = state();
        if (event.isComposing || current.disabled || current.readOnly) return;
        const direction = numberInputStepKey(event, current.step, isControlled);
        if (direction) performStep(direction, 1, event);
      },
      onBlur: (event: FocusEvent) => {
        if (disposed) {
          return;
        }
        const resetEvent = pendingResetEvent;
        const resetUndecided =
          resetEvent !== null &&
          resetEvent.eventPhase !== 0 &&
          !resetEvent.defaultPrevented;
        const flushedReset = resetUndecided ? false : flushPendingReset(false);
        propsOptions?.onBlur?.(event);
        if (flushedReset) {
          return;
        }
        const related = event.relatedTarget;
        if (
          related instanceof Node &&
          (related === incrementButtonEl ||
            related === decrementButtonEl ||
            Boolean(incrementButtonEl?.contains(related)) ||
            Boolean(decrementButtonEl?.contains(related)) ||
            Boolean(buttonsEl?.contains(related)))
        ) {
          return;
        }
        if (resetUndecided) {
          pendingDeferredBlurEvent = event;
          return;
        }
        commitBlurValue(event);
      }
    };
  };

  const getButtonsProps = (
    propsOptions?: SolidNumberInputButtonsPropsOptions
  ): SolidNumberInputButtonsProps => {
    const styled = propsOptions?.styled ?? isStyled();
    const className = joinClassNames(
      styled ? NUMBER_INPUT_BUTTONS_CLASS_NAME : undefined,
      propsOptions?.className
    );
    return {
      ...(className ? { class: className } : {}),
      ref: (element: HTMLDivElement) => {
        buttonsEl = element;
        propsOptions?.ref?.(element);
      }
    };
  };

  const getButtonProps = (
    direction: NumberInputStepDirection,
    propsOptions?: SolidNumberInputButtonPropsOptions
  ): SolidNumberInputButtonProps => {
    const styled = propsOptions?.styled ?? isStyled();
    return {
      ...getNumberInputButtonAttributes(state(), direction, {
        ...propsOptions,
        styled
      }),
      ref: (element: HTMLButtonElement) => {
        if (direction === 'up') {
          incrementButtonEl = element;
        } else {
          decrementButtonEl = element;
        }
        propsOptions?.ref?.(element);
      },
      onClick: (event: MouseEvent) => {
        if (disposed) {
          return;
        }
        propsOptions?.onClick?.(event);
        if (event.defaultPrevented) {
          return;
        }
        performStep(direction, 1, event);
      }
    };
  };

  const getIncrementButtonProps = (
    propsOptions?: SolidNumberInputButtonPropsOptions
  ): SolidNumberInputButtonProps => getButtonProps('up', propsOptions);

  const getDecrementButtonProps = (
    propsOptions?: SolidNumberInputButtonPropsOptions
  ): SolidNumberInputButtonProps => getButtonProps('down', propsOptions);

  const getIconProps = (
    direction: NumberInputStepDirection,
    propsOptions?: NumberInputClassOptions
  ): SolidNumberInputIconProps => {
    const styled = propsOptions?.styled ?? isStyled();
    const className = joinClassNames(
      styled ? NUMBER_INPUT_ICON_CLASS_NAME : undefined,
      styled
        ? direction === 'up'
          ? NUMBER_INPUT_ICON_UP_CLASS_NAME
          : NUMBER_INPUT_ICON_DOWN_CLASS_NAME
        : undefined,
      propsOptions?.className
    );
    return {
      'aria-hidden': 'true',
      ...(className ? { class: className } : {})
    };
  };

  return {
    value,
    inputValue,
    state,
    disabled,
    readOnly,
    buttonsDisabled,
    variant,
    setValue,
    stepUp,
    stepDown,
    getRootProps,
    getFieldProps,
    getInputProps,
    getButtonsProps,
    getIncrementButtonProps,
    getDecrementButtonProps,
    getIconProps
  };
}

export {
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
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
export const createNumberInputRef =
  /* @__PURE__ */ solidControl(mountNumberInput);

export const createClientNumberInputRef = /* @__PURE__ */ solidControl(
  mountClientNumberInput
);
