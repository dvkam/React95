import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeMount,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type PropType
} from 'vue';

import { createRefBinding, type ElementRef } from '../common/elementProps';
import { formatSize } from './binding';
import {
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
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
  type NumberInputFieldAttributes,
  type NumberInputInputAttributes,
  type NumberInputRootAttributes,
  type NumberInputState,
  type NumberInputStep,
  type NumberInputStepDirection,
  type NumberInputVariant
} from './core';
import {
  setNumberInputDefault,
  numberInputStepKey,
  notifyNumberInputStep,
  isNumberInputStepEvent
} from './step';

export {
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  formatNumberInputValue,
  parseNumberInputValue,
  stepNumberInputElement,
  stepNumberValue,
  type NumberInputStep,
  type NumberInputStepDirection,
  type NumberInputVariant
};

export type VueNumberInputProps = {
  readonly hydrate?: boolean;
  readonly inputRef?: ElementRef<HTMLInputElement>;
  readonly modelValue?: number | undefined;
  readonly value?: number | undefined;
  readonly defaultValue?: number | undefined;
  readonly form?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly required?: boolean | undefined;
  readonly min?: number | undefined;
  readonly max?: number | undefined;
  readonly step?: NumberInputStep | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly variant?: NumberInputVariant | undefined;
  readonly width?: string | number | undefined;
  readonly styled?: boolean | undefined;
  readonly as?: string | undefined;
  readonly id?: string | undefined;
  readonly name?: string | undefined;
  readonly ariaLabel?: string | undefined;
  readonly ariaLabelledBy?: string | undefined;
  readonly ariaDescribedBy?: string | undefined;
  readonly incrementLabel?: string | undefined;
  readonly decrementLabel?: string | undefined;
};

export type UseNumberInputOptions = {
  readonly value?: MaybeRefOrGetter<number | undefined>;
  readonly min?: MaybeRefOrGetter<number | undefined>;
  readonly max?: MaybeRefOrGetter<number | undefined>;
  readonly step?: MaybeRefOrGetter<NumberInputStep | undefined>;
  readonly disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly readOnly?: MaybeRefOrGetter<boolean | undefined>;
  readonly variant?: MaybeRefOrGetter<NumberInputVariant | undefined>;
  readonly id?: MaybeRefOrGetter<string | undefined>;
  readonly name?: MaybeRefOrGetter<string | undefined>;
  readonly ariaLabel?: MaybeRefOrGetter<string | undefined>;
  readonly ariaLabelledBy?: MaybeRefOrGetter<string | undefined>;
  readonly ariaDescribedBy?: MaybeRefOrGetter<string | undefined>;
  readonly incrementLabel?: MaybeRefOrGetter<string | undefined>;
  readonly decrementLabel?: MaybeRefOrGetter<string | undefined>;
  readonly styled?: MaybeRefOrGetter<boolean | undefined>;
};

export type UseNumberInputReturn = {
  readonly state: ComputedRef<NumberInputState>;
  readonly rootAttrs: ComputedRef<NumberInputRootAttributes>;
  readonly fieldAttrs: ComputedRef<NumberInputFieldAttributes>;
  readonly inputAttrs: ComputedRef<NumberInputInputAttributes>;
  readonly getButtonAttrs: (
    direction: NumberInputStepDirection,
    options?: NumberInputClassOptions
  ) => NumberInputButtonAttributes;
  readonly stepValue: (
    direction: NumberInputStepDirection,
    count?: number
  ) => number | undefined;
  readonly stepInputElement: (
    input: HTMLInputElement | null,
    direction: NumberInputStepDirection,
    count?: number,
    options?: { readonly commit?: boolean }
  ) => number | undefined;
};

function resolveOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function invokeAttrListener(handler: unknown, event: Event): void {
  if (typeof handler === 'function') {
    (handler as (e: Event) => void)(event);
    return;
  }
  if (Array.isArray(handler)) {
    for (const item of handler) {
      if (typeof item === 'function') {
        (item as (e: Event) => void)(event);
      }
    }
  }
}

export function useNumberInput(
  options: UseNumberInputOptions = {}
): UseNumberInputReturn {
  const state = computed(() => {
    const value = toValue(options.value);
    const min = toValue(options.min);
    const max = toValue(options.max);
    const step = toValue(options.step);
    const disabled = toValue(options.disabled);
    const readOnly = toValue(options.readOnly);
    const variant = toValue(options.variant);
    const id = toValue(options.id);
    const name = toValue(options.name);
    const ariaLabel = toValue(options.ariaLabel);
    const ariaLabelledBy = toValue(options.ariaLabelledBy);
    const ariaDescribedBy = toValue(options.ariaDescribedBy);
    const incrementLabel = toValue(options.incrementLabel);
    const decrementLabel = toValue(options.decrementLabel);

    return createNumberInputState({
      ...(value !== undefined ? { value } : {}),
      ...(min !== undefined ? { min } : {}),
      ...(max !== undefined ? { max } : {}),
      ...(step !== undefined ? { step } : {}),
      ...(disabled !== undefined ? { disabled } : {}),
      ...(readOnly !== undefined ? { readOnly } : {}),
      ...(variant !== undefined ? { variant } : {}),
      ...(id !== undefined ? { id } : {}),
      ...(name !== undefined ? { name } : {}),
      ...(ariaLabel !== undefined ? { ariaLabel } : {}),
      ...(ariaLabelledBy !== undefined ? { ariaLabelledBy } : {}),
      ...(ariaDescribedBy !== undefined ? { ariaDescribedBy } : {}),
      ...(incrementLabel !== undefined ? { incrementLabel } : {}),
      ...(decrementLabel !== undefined ? { decrementLabel } : {})
    });
  });

  const styled = computed(() => toValue(options.styled) ?? true);

  const rootAttrs = computed(() =>
    getNumberInputRootAttributes(state.value, { styled: styled.value })
  );

  const fieldAttrs = computed(() =>
    getNumberInputFieldAttributes({ styled: styled.value })
  );

  const inputAttrs = computed(() =>
    getNumberInputInputAttributes(state.value, { styled: styled.value })
  );

  return {
    state,
    rootAttrs,
    fieldAttrs,
    inputAttrs,
    getButtonAttrs: (direction, buttonOptions) =>
      getNumberInputButtonAttributes(state.value, direction, {
        styled: buttonOptions?.styled ?? styled.value,
        ...(buttonOptions?.className !== undefined
          ? { className: buttonOptions.className }
          : {})
      }),
    stepValue: (direction, count = 1) =>
      stepNumberValue(
        state.value.value,
        direction,
        {
          min: state.value.min,
          max: state.value.max,
          step: state.value.step
        },
        count
      ),
    stepInputElement: (input, direction, count = 1, stepOptions) =>
      input
        ? stepNumberInputElement(input, direction, count, stepOptions)
        : undefined
  };
}

export const NumberInput = defineComponent({
  name: 'Kit95NumberInput',
  inheritAttrs: false,
  props: {
    hydrate: Boolean,
    modelValue: {
      type: Number as PropType<number | undefined>,
      default: undefined
    },
    value: {
      type: Number as PropType<number | undefined>,
      default: undefined
    },
    defaultValue: {
      type: Number as PropType<number | undefined>,
      default: undefined
    },
    inputRef: [Object, Function] as PropType<ElementRef<HTMLInputElement>>,
    form: String,
    placeholder: String,
    required: Boolean,
    min: {
      type: Number as PropType<number | undefined>,
      default: undefined
    },
    max: {
      type: Number as PropType<number | undefined>,
      default: undefined
    },
    step: {
      type: [Number, String] as PropType<NumberInputStep>,
      default: 1
    },
    disabled: {
      type: Boolean,
      default: false
    },
    readOnly: {
      type: Boolean,
      default: false
    },
    variant: {
      type: String as PropType<NumberInputVariant>,
      default: 'default'
    },
    width: {
      type: [String, Number] as PropType<string | number | undefined>,
      default: undefined
    },
    styled: {
      type: Boolean,
      default: true
    },
    as: {
      type: String,
      default: 'div'
    },
    id: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    name: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    ariaLabel: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    ariaLabelledBy: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    ariaDescribedBy: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    incrementLabel: {
      type: String,
      default: NUMBER_INPUT_DEFAULT_INCREMENT_LABEL
    },
    decrementLabel: {
      type: String,
      default: NUMBER_INPUT_DEFAULT_DECREMENT_LABEL
    }
  },
  emits: {
    'update:modelValue': (_: number) => true,
    change: (_: number, _1?: Event) => true
  },
  setup(props, { attrs, emit, expose }) {
    const internalValue = ref<number | undefined>(props.defaultValue);
    let inputEl: HTMLInputElement | null = null;
    let buttonsEl: HTMLDivElement | null = null;
    let boundForm: HTMLFormElement | null = null;
    let isUnmounted = false;
    let pendingBlurCommit = false;
    let pendingResetTimer: ReturnType<typeof setTimeout> | null = null;
    let pendingResetEvent: Event | null = null;
    let deferredResetBlurEvent: FocusEvent | null = null;
    let resetSupersededByControlledUpdate = false;
    let resetInvalidationSeq = 0;

    const isControlled = computed(
      () => props.modelValue !== undefined || props.value !== undefined
    );

    const currentValue = computed(
      () => props.modelValue ?? props.value ?? internalValue.value
    );

    const clearPendingReset = () => {
      if (pendingResetTimer !== null) {
        clearTimeout(pendingResetTimer);
        pendingResetTimer = null;
      }
      pendingResetEvent = null;
      deferredResetBlurEvent = null;
      resetSupersededByControlledUpdate = false;
    };

    const invalidatePendingReset = () => {
      resetInvalidationSeq += 1;
      clearPendingReset();
    };

    watch(
      () => [props.modelValue, props.value],
      () => {
        if (isControlled.value && pendingResetEvent !== null) {
          if (
            pendingResetEvent.eventPhase === Event.NONE &&
            !pendingResetEvent.defaultPrevented
          ) {
            pendingBlurCommit = false;
            clearPendingReset();
          } else {
            resetSupersededByControlledUpdate = true;
          }
        }
      },
      { flush: 'sync' }
    );

    const applyFormReset = () => {
      pendingBlurCommit = false;
      if (!isControlled.value) {
        internalValue.value = props.defaultValue;
        if (inputEl) {
          inputEl.value = formatNumberInputValue(props.defaultValue);
        }
      } else if (inputEl) {
        inputEl.value = formatNumberInputValue(currentValue.value);
      }
    };

    const flushCompletedResetIfNeeded = (forInputBlur = false): boolean => {
      const resetEvent = pendingResetEvent;
      if (!resetEvent) {
        return false;
      }
      if (resetEvent.defaultPrevented) {
        clearPendingReset();
        return false;
      }
      if (resetEvent.eventPhase === Event.NONE) {
        const superseded = resetSupersededByControlledUpdate;
        clearPendingReset();
        applyFormReset();
        return forInputBlur ? !superseded : true;
      }
      return false;
    };

    const commitBlur = (event: FocusEvent) => {
      pendingBlurCommit = false;
      if (inputEl?.matches(':disabled') || props.readOnly) return;
      if (inputEl) {
        const formatted = formatNumberInputValue(currentValue.value);
        if (inputEl.value !== formatted || inputEl.validity.badInput) {
          inputEl.value = formatted;
        }
      }
      if (currentValue.value !== undefined) {
        emit('change', currentValue.value, event);
      }
    };

    const onFormReset = (event: Event) => {
      clearPendingReset();
      const seq = resetInvalidationSeq;
      pendingResetEvent = event;
      pendingResetTimer = setTimeout(() => {
        pendingResetTimer = null;
        const blurEvent = deferredResetBlurEvent;
        if (pendingResetEvent === event) {
          pendingResetEvent = null;
          deferredResetBlurEvent = null;
          resetSupersededByControlledUpdate = false;
        }
        if (isUnmounted || seq !== resetInvalidationSeq) {
          return;
        }
        if (event.defaultPrevented) {
          if (blurEvent !== null) {
            commitBlur(blurEvent);
          }
          return;
        }
        applyFormReset();
      }, 0);
    };

    const detachFormListener = () => {
      if (boundForm) {
        boundForm.removeEventListener('reset', onFormReset, true);
        boundForm = null;
      }
    };

    const attachFormListener = () => {
      const nextForm = inputEl?.form ?? null;
      if (nextForm === boundForm) {
        return;
      }
      detachFormListener();
      if (nextForm) {
        boundForm = nextForm;
        boundForm.addEventListener('reset', onFormReset, true);
      }
    };

    // During SSR Vue must print the reset value. On the first client
    // render, omit the value patch to keep even partial numeric drafts.
    let adopt = false;
    onBeforeMount(() => {
      adopt = props.hydrate && !isControlled.value;
    });

    const bind = createRefBinding<HTMLInputElement>();
    const setInputElement = (el: unknown) => {
      const nextEl = el instanceof HTMLInputElement ? el : null;
      // Vue mirrors its live value to the attribute on each patch.
      if (nextEl) {
        if (adopt) {
          adopt = false;
          if (!nextEl.hasAttribute('value'))
            nextEl.defaultValue = formatNumberInputValue(props.defaultValue);
          if (!nextEl.validity.badInput && nextEl.value !== nextEl.defaultValue)
            internalValue.value = parseNumberInputValue(nextEl.value);
        }
        setNumberInputDefault(
          nextEl,
          isControlled.value ? currentValue.value : props.defaultValue
        );
      }
      bind(props.inputRef, nextEl ?? undefined);
      inputEl = nextEl;
      attachFormListener();
    };

    const setButtonsElement = (el: unknown) => {
      buttonsEl = el instanceof HTMLDivElement ? el : null;
    };

    // Match the disabled server buttons until Vue can handle a step.
    const pending = ref(props.hydrate);
    onMounted(() => {
      pending.value = false;
      attachFormListener();
    });
    onBeforeUnmount(() => {
      isUnmounted = true;
      invalidatePendingReset();
      detachFormListener();
    });

    const performStep = (
      direction: NumberInputStepDirection,
      event?: Event
    ): number | undefined => {
      if (!inputEl || props.disabled || props.readOnly) {
        return undefined;
      }

      if (!flushCompletedResetIfNeeded()) {
        invalidatePendingReset();
      }
      pendingBlurCommit = false;
      const field = inputEl;
      const previous = field.value;
      const nextValue = stepNumberInputElement(field, direction, 1, {
        commit: true
      });
      if (nextValue === undefined) {
        return undefined;
      }

      if (!isControlled.value) {
        internalValue.value = nextValue;
      }
      notifyNumberInputStep(field, previous);
      if (inputEl !== field || isUnmounted) return;
      if (
        !flushCompletedResetIfNeeded() &&
        isControlled.value &&
        field.valueAsNumber === nextValue
      )
        field.value = previous;
      emit('update:modelValue', nextValue);
      emit('change', nextValue, event);
      return nextValue;
    };

    expose({
      focus: () => inputEl?.focus(),
      blur: () => inputEl?.blur(),
      stepUp: () => performStep('up'),
      stepDown: () => performStep('down')
    });

    return () => {
      const {
        class: attrClass,
        style: attrStyle,
        onBlur: attrOnBlur,
        onFocus: attrOnFocus,
        onInput: attrOnInput,
        onKeydown: attrOnKeydown,
        'aria-label': attrAriaLabel,
        'aria-labelledby': attrAriaLabelledBy,
        'aria-describedby': attrAriaDescribedBy,
        ...restAttrs
      } = attrs;

      const resolvedAriaLabel =
        resolveOptionalString(props.ariaLabel) ??
        resolveOptionalString(attrAriaLabel);
      const resolvedAriaLabelledBy =
        resolveOptionalString(props.ariaLabelledBy) ??
        resolveOptionalString(attrAriaLabelledBy);
      const resolvedAriaDescribedBy =
        resolveOptionalString(props.ariaDescribedBy) ??
        resolveOptionalString(attrAriaDescribedBy);

      const state = createNumberInputState({
        value: currentValue.value,
        min: props.min,
        max: props.max,
        step: props.step,
        disabled: props.disabled,
        readOnly: props.readOnly,
        variant: props.variant,
        id: props.id,
        name: props.name,
        ariaLabel: resolvedAriaLabel,
        ariaLabelledBy: resolvedAriaLabelledBy,
        ariaDescribedBy: resolvedAriaDescribedBy,
        incrementLabel: props.incrementLabel,
        decrementLabel: props.decrementLabel
      });

      const rootAttrs = getNumberInputRootAttributes(state, {
        styled: props.styled
      });
      const fieldAttrs = getNumberInputFieldAttributes({
        styled: props.styled
      });
      const { value: renderedValue, ...inputAttrs } =
        getNumberInputInputAttributes(state, {
          styled: props.styled
        });
      const buttons = pending.value
        ? { ...state, buttonsDisabled: true }
        : state;
      const incButtonAttrs = getNumberInputButtonAttributes(buttons, 'up', {
        styled: props.styled
      });
      const decButtonAttrs = getNumberInputButtonAttributes(buttons, 'down', {
        styled: props.styled
      });

      const widthStyle =
        props.width !== undefined
          ? { width: formatSize(props.width) }
          : props.styled
            ? { width: 'auto' }
            : undefined;

      const handleInput = (event: Event) => {
        invokeAttrListener(attrOnInput, event);
        if (isNumberInputStepEvent(event)) return;
        if (props.disabled || props.readOnly) {
          return;
        }
        const target = event.target;
        if (
          !(target instanceof HTMLInputElement) ||
          target.matches(':disabled')
        ) {
          return;
        }
        invalidatePendingReset();
        if (target.value === '' && target.validity.badInput) {
          return;
        }
        const parsed = parseNumberInputValue(target.value);
        if (!isControlled.value) {
          internalValue.value = parsed;
        }
        emit('update:modelValue', parsed);
        if (isControlled.value) {
          void nextTick(() => {
            if (isUnmounted || !inputEl || inputEl.validity.badInput) {
              return;
            }
            const domParsed = parseNumberInputValue(inputEl.value);
            const boundValue = currentValue.value;
            const bothNaN =
              Number.isNaN(domParsed) &&
              (boundValue === undefined || Number.isNaN(boundValue));
            if (!bothNaN && domParsed !== boundValue) {
              inputEl.value = formatNumberInputValue(boundValue);
            }
          });
        }
      };

      const handleFocus = (event: FocusEvent) => {
        pendingBlurCommit = false;
        deferredResetBlurEvent = null;
        invokeAttrListener(attrOnFocus, event);
      };

      const handleKeyDown = (event: KeyboardEvent) => {
        invokeAttrListener(attrOnKeydown, event);
        if (event.isComposing || props.disabled || props.readOnly) return;
        const direction = numberInputStepKey(
          event,
          props.step,
          isControlled.value
        );
        if (direction) performStep(direction, event);
      };

      const handleBlur = (event: FocusEvent) => {
        invokeAttrListener(attrOnBlur, event);
        if (flushCompletedResetIfNeeded(true)) {
          return;
        }
        if (
          event.relatedTarget instanceof Node &&
          buttonsEl?.contains(event.relatedTarget)
        ) {
          pendingBlurCommit = true;
          return;
        }
        if (
          pendingResetEvent !== null &&
          pendingResetEvent.eventPhase !== Event.NONE &&
          !pendingResetEvent.defaultPrevented
        ) {
          pendingBlurCommit = false;
          deferredResetBlurEvent = event;
          return;
        }
        commitBlur(event);
      };

      const handleButtonBlur = (event: FocusEvent) => {
        if (flushCompletedResetIfNeeded()) {
          return;
        }
        if (!pendingBlurCommit) {
          return;
        }
        if (event.relatedTarget === inputEl) {
          pendingBlurCommit = false;
          return;
        }
        if (
          event.relatedTarget instanceof Node &&
          buttonsEl?.contains(event.relatedTarget)
        ) {
          return;
        }
        if (
          pendingResetEvent !== null &&
          pendingResetEvent.eventPhase !== Event.NONE &&
          !pendingResetEvent.defaultPrevented
        ) {
          pendingBlurCommit = false;
          deferredResetBlurEvent = event;
          return;
        }
        commitBlur(event);
      };

      const activeInput = inputEl;
      const shouldPreserveFocusedDraft =
        activeInput !== null &&
        activeInput.matches(':focus') &&
        (activeInput.validity.badInput ||
          (activeInput.value !== '' &&
            currentValue.value !== undefined &&
            parseNumberInputValue(activeInput.value) === currentValue.value));
      const renderedInputValue = shouldPreserveFocusedDraft
        ? activeInput.value
        : renderedValue;

      return h(
        props.as,
        {
          ...restAttrs,
          ...rootAttrs,
          class: [rootAttrs.class, attrClass],
          style:
            props.width === undefined
              ? [widthStyle, attrStyle]
              : [attrStyle, widthStyle]
        },
        [
          h(
            'div',
            {
              ...fieldAttrs,
              'data-testid':
                state.variant === 'flat' ? 'variant-flat' : 'variant-default'
            },
            [
              h('input', {
                ...inputAttrs,
                form: props.form,
                placeholder: props.placeholder,
                required: props.required,
                // Assigning even an empty value clears drafts such as "1e".
                ...(adopt ||
                (props.hydrate &&
                  !isControlled.value &&
                  activeInput?.validity.badInput)
                  ? {}
                  : { value: renderedInputValue }),
                ref: setInputElement,
                onFocus: handleFocus,
                onInput: handleInput,
                onKeydown: handleKeyDown,
                onBlur: handleBlur
              })
            ]
          ),
          h(
            'div',
            {
              ref: setButtonsElement,
              class: props.styled ? NUMBER_INPUT_CLASS_NAMES.buttons : undefined
            },
            [
              h(
                'button',
                {
                  ...incButtonAttrs,
                  'data-testid': 'increment',
                  onBlur: handleButtonBlur,
                  onClick: (event: MouseEvent) => {
                    if (!event.defaultPrevented) performStep('up', event);
                  }
                },
                [
                  h('span', {
                    class: props.styled
                      ? `${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconUp}`
                      : undefined,
                    'aria-hidden': 'true'
                  })
                ]
              ),
              h(
                'button',
                {
                  ...decButtonAttrs,
                  'data-testid': 'decrement',
                  onBlur: handleButtonBlur,
                  onClick: (event: MouseEvent) => {
                    if (!event.defaultPrevented) performStep('down', event);
                  }
                },
                [
                  h('span', {
                    class: props.styled
                      ? `${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconDown}`
                      : undefined,
                    'aria-hidden': 'true'
                  })
                ]
              )
            ]
          )
        ]
      );
    };
  }
});
