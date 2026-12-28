import {
  forwardRef,
  startTransition,
  useCallback,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import type {
  CSSProperties,
  ElementType,
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  SyntheticEvent
} from 'react';

import { Button } from '../Button/Button';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import useForkRef from '../common/hooks/useForkRef';
import { useNativePreview } from '../common/hooks/useNativePreview';
import { resetRoot } from '../common/observeReset';
import { getSize } from '../common/utils';
import type { CommonStyledProps } from '../types';
import { observeNumberInputResetReads } from './resetRead';
import {
  formatNumberInputValue,
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  numberInputStepKey,
  notifyNumberInputStep,
  isNumberInputStepEvent,
  setNumberInputDefault,
  parseNumberInputValue,
  stepNumberInputElement,
  type NumberInputStepDirection,
  type NumberInputVariant
} from './step';

export { NUMBER_INPUT_CLASS_NAME };

type NumberInputProps = {
  'aria-describedby'?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  decrementLabel?: string;
  defaultValue?: number;
  disabled?: boolean;
  form?: string;
  id?: string;
  incrementLabel?: string;
  max?: number;
  min?: number;
  name?: string;
  placeholder?: string;
  readOnly?: boolean;
  required?: boolean;
  step?: number | 'any';
  onChange?: (value: number) => void;
  style?: CSSProperties;
  value?: number;
  variant?: NumberInputVariant;
  width?: string | number;
} & CommonStyledProps;

const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      'aria-describedby': ariaDescribedBy,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      as = 'div',
      className,
      decrementLabel = NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
      defaultValue,
      disabled = false,
      form,
      id,
      incrementLabel = NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
      max,
      min,
      name,
      onChange,
      placeholder,
      readOnly = false,
      required,
      step = 1,
      style,
      value,
      variant = 'default',
      width,
      ...otherProps
    },
    ref
  ) => {
    const isControlled = value !== undefined;
    const [valueDerived, setValueState] = useControlledOrUncontrolled({
      defaultValue,
      onChange,
      readOnly,
      value
    });

    const inputRef = useRef<HTMLInputElement>(null);
    const buttonsRef = useRef<HTMLDivElement>(null);
    const pendingBlurCommitRef = useRef(false);
    const controlledEdit = useRef(false);
    // A parent update invalidates an unfinished draft.
    const [draftFor, setDraftFor] = useState<number>();
    if (draftFor !== undefined && !Object.is(draftFor, value)) {
      setDraftFor(undefined);
    }
    const [exit, setExit] = useState<symbol>();
    const pendingExit = useRef<symbol | undefined>(undefined);
    const latestControlledValueRef = useRef(value);
    const cancelPendingResetRef = useRef<() => void>(() => {});
    const discardDeferredBlurRef = useRef<() => void>(() => {});
    const flushPendingResetRef = useRef<() => boolean>(() => false);
    const deferBlurIfResetDispatchingRef = useRef<
      (commit: () => void) => boolean
    >(() => false);
    const mergedRef = useForkRef(inputRef, ref);
    const native = useNativePreview();

    // React keeps the native value while hydrating. Seed uncontrolled state
    // before the next render or blur can replace an early edit.
    useLayoutEffect(() => {
      const input = inputRef.current;
      if (!native || !input) return;
      if (value !== undefined) {
        const expected = formatNumberInputValue(value);
        if (input.value !== expected || input.validity.badInput)
          input.value = expected;
      } else if (
        input.value !== input.defaultValue ||
        input.validity.badInput
      ) {
        setValueState(parseNumberInputValue(input.value));
      }
    }, [native, value, setValueState]);

    const handleInputChange = useCallback(
      (e: SyntheticEvent<HTMLInputElement>) => {
        if (isNumberInputStepEvent(e.nativeEvent)) return;
        pendingExit.current = undefined;
        cancelPendingResetRef.current();
        const newValue = parseNumberInputValue(e.currentTarget.value);
        if (!isControlled) {
          setValueState(newValue);
          return;
        }
        // A partial number such as "-" also has an empty value. Let the
        // browser keep that draft without reporting an intentional clear.
        controlledEdit.current = true;
        setDraftFor(e.currentTarget.validity.badInput ? value : undefined);
        if (!e.currentTarget.validity.badInput) onChange?.(newValue);
      },
      [isControlled, onChange, setValueState, value]
    );

    // Clearing an incomplete number leaves input.value at "". React
    // skips onChange in that case, but the browser still fires input.
    const handleDraftInput = useCallback(
      (event: SyntheticEvent<HTMLInputElement>) => {
        const input = event.currentTarget;
        if (input.value === '' && !input.validity.badInput) {
          handleInputChange(event);
        }
      },
      [handleInputChange]
    );

    const handleStep = useCallback(
      (direction: NumberInputStepDirection) => {
        const input = inputRef.current;
        if (!flushPendingResetRef.current()) cancelPendingResetRef.current();
        pendingExit.current = undefined;
        pendingBlurCommitRef.current = false;
        if (!input) {
          return;
        }

        const previous = input.value;
        const nextValue = stepNumberInputElement(input, direction, 1, {
          commit: true
        });
        if (nextValue === undefined) {
          return;
        }

        controlledEdit.current = false;
        setDraftFor(undefined);
        setValueState(nextValue);
        notifyNumberInputStep(input, previous);
        if (inputRef.current !== input) return;
        // A form listener can reset the field or commit a new prop.
        if (
          !flushPendingResetRef.current() &&
          isControlled &&
          Object.is(latestControlledValueRef.current, value) &&
          input.valueAsNumber === nextValue
        )
          input.value = previous;
        onChange?.(nextValue);
      },
      [isControlled, onChange, setValueState, value]
    );

    // Blur is a discrete event. It can run ahead of an update the parent
    // already scheduled. Report the prop React commits with the exit instead
    // of echoing the previous render's value into the parent.
    const commitBlur = useCallback(() => {
      if (!isControlled) {
        if (valueDerived !== undefined) onChange?.(valueDerived);
        return;
      }
      if (!onChange) return;
      const next = Symbol();
      pendingExit.current = next;
      startTransition(() => setExit(next));
    }, [isControlled, onChange, valueDerived]);

    useLayoutEffect(() => {
      if (exit === undefined || pendingExit.current !== exit) return;
      pendingExit.current = undefined;
      if (value !== undefined) onChange?.(value);
    }, [exit, onChange, value]);

    const leaveControl = useCallback(() => {
      pendingBlurCommitRef.current = false;
      if (controlledEdit.current) {
        controlledEdit.current = false;
        setDraftFor(undefined);
        flushPendingResetRef.current();
        return;
      }
      if (deferBlurIfResetDispatchingRef.current(commitBlur)) return;
      if (!flushPendingResetRef.current()) commitBlur();
    }, [commitBlur]);

    const onBlur = useCallback(
      (e: FocusEvent<HTMLInputElement>) => {
        if (
          e.relatedTarget instanceof Node &&
          buttonsRef.current?.contains(e.relatedTarget)
        ) {
          pendingBlurCommitRef.current = true;
          return;
        }
        leaveControl();
      },
      [leaveControl]
    );

    const onButtonsBlur = useCallback(
      (e: FocusEvent<HTMLDivElement>) => {
        const related = e.relatedTarget;
        if (related === inputRef.current) {
          pendingBlurCommitRef.current = false;
          return;
        }
        if (related instanceof Node && buttonsRef.current?.contains(related)) {
          return;
        }
        if (pendingBlurCommitRef.current) leaveControl();
      },
      [leaveControl]
    );

    const stepUp = useCallback(
      (event: MouseEvent) => {
        if (!event.defaultPrevented) handleStep('up');
      },
      [handleStep]
    );

    const stepDown = useCallback(
      (event: MouseEvent) => {
        if (!event.defaultPrevented) handleStep('down');
      },
      [handleStep]
    );

    const handleInputKeyDown = useCallback(
      (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.nativeEvent.isComposing || readOnly) return;
        const direction = numberInputStepKey(e, step, isControlled);
        if (direction) handleStep(direction);
      },
      [handleStep, isControlled, readOnly, step]
    );

    useLayoutEffect(() => {
      latestControlledValueRef.current = value;
      if (isControlled) {
        discardDeferredBlurRef.current();
      }
    }, [isControlled, value]);

    useLayoutEffect(() => {
      const element = inputRef.current;
      if (!element) return;
      const root = resetRoot(element);
      let stopObserving: (() => void) | undefined;
      let cancelled = false;
      let pendingResetTimer: ReturnType<typeof setTimeout> | undefined;
      let pendingResetEvent: Event | null = null;
      let deferredBlurCommit: (() => void) | null = null;

      const discardDeferredBlur = () => {
        deferredBlurCommit = null;
      };

      const cancelPendingReset = () => {
        stopObserving?.();
        stopObserving = undefined;
        if (pendingResetTimer !== undefined) {
          clearTimeout(pendingResetTimer);
          pendingResetTimer = undefined;
        }
        pendingResetEvent = null;
        deferredBlurCommit = null;
      };

      const deferBlurIfResetDispatching = (commit: () => void): boolean => {
        if (pendingResetEvent !== null && pendingResetEvent.eventPhase !== 0) {
          deferredBlurCommit = commit;
          return true;
        }
        return false;
      };

      const flushPendingReset = (): boolean => {
        const resetEvent = pendingResetEvent;
        if (resetEvent !== null && resetEvent.eventPhase !== 0) {
          return false;
        }
        const commitDeferredBlur = deferredBlurCommit;
        cancelPendingReset();
        if (cancelled || !resetEvent) {
          return false;
        }
        if (resetEvent.defaultPrevented) {
          commitDeferredBlur?.();
          return false;
        }
        pendingBlurCommitRef.current = false;
        if (isControlled) {
          controlledEdit.current = false;
          setDraftFor(undefined);
        } else {
          setValueState(defaultValue);
        }
        element.value = formatNumberInputValue(
          isControlled ? latestControlledValueRef.current : defaultValue
        );
        return true;
      };

      cancelPendingResetRef.current = cancelPendingReset;
      discardDeferredBlurRef.current = discardDeferredBlur;
      flushPendingResetRef.current = flushPendingReset;
      deferBlurIfResetDispatchingRef.current = deferBlurIfResetDispatching;

      const readResetValue = () => {
        if (
          pendingResetEvent?.eventPhase !== Event.NONE ||
          pendingResetEvent.defaultPrevented
        )
          return undefined;
        return formatNumberInputValue(
          isControlled ? latestControlledValueRef.current : defaultValue
        );
      };

      const handleReset = (event: Event) => {
        if (event.target !== element.form) return;
        // A canceled second reset must leave the first reset's value intact.
        flushPendingReset();
        setNumberInputDefault(
          element,
          isControlled ? latestControlledValueRef.current : defaultValue
        );
        pendingExit.current = undefined;
        pendingResetEvent = event;
        // A detached field may have acquired its form since mount.
        stopObserving ??= observeNumberInputResetReads(element, readResetValue);
        pendingResetTimer = setTimeout(flushPendingReset, 0);
      };
      root.addEventListener('reset', handleReset, true);
      return () => {
        cancelled = true;
        cancelPendingReset();
        cancelPendingResetRef.current = () => {};
        discardDeferredBlurRef.current = () => {};
        flushPendingResetRef.current = () => false;
        deferBlurIfResetDispatchingRef.current = () => false;
        root.removeEventListener('reset', handleReset, true);
      };
    }, [as, defaultValue, form, isControlled, setValueState]);

    const Component = as as ElementType;
    const hasRootClass =
      typeof className === 'string' &&
      className.split(/\s+/).includes(NUMBER_INPUT_CLASS_NAME);
    const mergedClassName = className
      ? hasRootClass
        ? className
        : `${NUMBER_INPUT_CLASS_NAME} ${className}`
      : NUMBER_INPUT_CLASS_NAME;

    const buttonsDisabled = native || disabled || readOnly || step === 'any';
    const buttonVariant = variant === 'flat' ? 'flat' : 'raised';
    const inputValue =
      draftFor !== undefined ||
      valueDerived === undefined ||
      Number.isNaN(valueDerived)
        ? ''
        : valueDerived;

    return (
      <Component
        className={mergedClassName}
        data-disabled={disabled ? '' : undefined}
        data-readonly={readOnly ? '' : undefined}
        data-variant={variant}
        style={{
          ...style,
          width: width !== undefined ? getSize(width) : (style?.width ?? 'auto')
        }}
        {...otherProps}
      >
        <div
          className={NUMBER_INPUT_CLASS_NAMES.field}
          data-testid={variant === 'flat' ? 'variant-flat' : 'variant-default'}
        >
          <input
            aria-describedby={ariaDescribedBy}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            className={NUMBER_INPUT_CLASS_NAMES.input}
            disabled={disabled}
            form={form}
            id={id}
            max={max}
            min={min}
            name={name}
            onBlur={onBlur}
            onChange={disabled || readOnly ? undefined : handleInputChange}
            onInput={
              draftFor !== undefined && !disabled && !readOnly
                ? handleDraftInput
                : undefined
            }
            onKeyDown={disabled ? undefined : handleInputKeyDown}
            placeholder={placeholder}
            readOnly={readOnly}
            required={required}
            ref={mergedRef}
            step={step}
            type='number'
            value={inputValue}
          />
        </div>
        <div
          className={NUMBER_INPUT_CLASS_NAMES.buttons}
          onBlur={onButtonsBlur}
          ref={buttonsRef}
        >
          <Button
            aria-label={incrementLabel}
            className={NUMBER_INPUT_CLASS_NAMES.button}
            data-number-input-action='increment'
            data-testid='increment'
            type='button'
            variant={buttonVariant}
            disabled={buttonsDisabled}
            onClick={stepUp}
          >
            <span
              className={`${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconUp}`}
              aria-hidden='true'
            />
          </Button>
          <Button
            aria-label={decrementLabel}
            className={NUMBER_INPUT_CLASS_NAMES.button}
            data-number-input-action='decrement'
            data-testid='decrement'
            type='button'
            variant={buttonVariant}
            disabled={buttonsDisabled}
            onClick={stepDown}
          >
            <span
              className={`${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconDown}`}
              aria-hidden='true'
            />
          </Button>
        </div>
      </Component>
    );
  }
);

NumberInput.displayName = 'NumberInput';

export { NumberInput, type NumberInputProps };
