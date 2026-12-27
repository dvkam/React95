import { forwardRef, useCallback, useEffect, useRef } from 'react';
import type {
  ChangeEvent,
  CSSProperties,
  ElementType,
  FocusEvent,
  KeyboardEvent
} from 'react';

import { Button } from '../Button/Button';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import { getSize } from '../common/utils';
import type { CommonStyledProps } from '../types';
import {
  formatNumberInputValue,
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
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
  defaultValue?: number;
  disabled?: boolean;
  id?: string;
  max?: number;
  min?: number;
  name?: string;
  readOnly?: boolean;
  step?: number;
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
      defaultValue,
      disabled = false,
      id,
      max,
      min,
      name,
      onChange,
      readOnly = false,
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
    const latestControlledValueRef = useRef(value);
    const cancelPendingResetRef = useRef<() => void>(() => {});
    const discardDeferredBlurRef = useRef<() => void>(() => {});
    const flushPendingResetRef = useRef<() => boolean>(() => false);
    const deferBlurIfResetDispatchingRef = useRef<
      (commit: () => void) => boolean
    >(() => false);
    const mergedRef = useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof ref === 'function') {
          const callbackRef: (instance: HTMLInputElement | null) => unknown =
            ref;
          const cleanup = callbackRef(node);
          if (typeof cleanup === 'function') {
            return () => {
              inputRef.current = null;
              (cleanup as () => void)();
            };
          }
          return undefined;
        }
        if (ref) {
          const targetRef = ref;
          targetRef.current = node;
          return () => {
            inputRef.current = null;
            targetRef.current = null;
          };
        }
        return undefined;
      },
      [ref]
    );

    const handleInputChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        cancelPendingResetRef.current();
        const newValue = parseNumberInputValue(e.target.value);
        setValueState(newValue);
      },
      [setValueState]
    );

    const handleStep = useCallback(
      (direction: NumberInputStepDirection) => {
        const input = inputRef.current;
        if (flushPendingResetRef.current()) {
          if (input && !isControlled) {
            input.value = formatNumberInputValue(defaultValue);
          }
        } else {
          cancelPendingResetRef.current();
        }
        pendingBlurCommitRef.current = false;
        if (!input) {
          return;
        }

        const nextValue = stepNumberInputElement(input, direction);
        if (nextValue === undefined) {
          return;
        }

        setValueState(nextValue);
        onChange?.(nextValue);
      },
      [defaultValue, isControlled, onChange, setValueState]
    );

    const onBlur = useCallback(
      (e: FocusEvent<HTMLInputElement>) => {
        if (
          e.relatedTarget instanceof Node &&
          buttonsRef.current?.contains(e.relatedTarget)
        ) {
          pendingBlurCommitRef.current = true;
          return;
        }
        if (
          deferBlurIfResetDispatchingRef.current(() => {
            pendingBlurCommitRef.current = false;
            if (valueDerived !== undefined) {
              onChange?.(valueDerived);
            }
          })
        ) {
          pendingBlurCommitRef.current = false;
          return;
        }
        if (flushPendingResetRef.current()) {
          pendingBlurCommitRef.current = false;
          return;
        }
        pendingBlurCommitRef.current = false;
        if (valueDerived !== undefined) {
          onChange?.(valueDerived);
        }
      },
      [onChange, valueDerived]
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
        if (!pendingBlurCommitRef.current) {
          return;
        }
        if (
          deferBlurIfResetDispatchingRef.current(() => {
            pendingBlurCommitRef.current = false;
            if (valueDerived !== undefined) {
              onChange?.(valueDerived);
            }
          })
        ) {
          pendingBlurCommitRef.current = false;
          return;
        }
        if (flushPendingResetRef.current()) {
          pendingBlurCommitRef.current = false;
          return;
        }
        const isStillPending = (): boolean => pendingBlurCommitRef.current;
        if (!isStillPending()) {
          return;
        }
        pendingBlurCommitRef.current = false;
        if (valueDerived !== undefined) {
          onChange?.(valueDerived);
        }
      },
      [onChange, valueDerived]
    );

    const stepUp = useCallback(() => {
      handleStep('up');
    }, [handleStep]);

    const stepDown = useCallback(() => {
      handleStep('down');
    }, [handleStep]);

    const handleInputKeyDown = useCallback(
      (e: KeyboardEvent<HTMLInputElement>) => {
        if (!isControlled) {
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          handleStep('up');
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          handleStep('down');
        }
      },
      [handleStep, isControlled]
    );

    useEffect(() => {
      latestControlledValueRef.current = value;
      if (isControlled) {
        discardDeferredBlurRef.current();
      }
    }, [isControlled, value]);

    useEffect(() => {
      const form = inputRef.current?.form;
      if (!form) {
        cancelPendingResetRef.current = () => {};
        discardDeferredBlurRef.current = () => {};
        flushPendingResetRef.current = () => false;
        deferBlurIfResetDispatchingRef.current = () => false;
        return undefined;
      }
      let cancelled = false;
      let pendingResetTimer: ReturnType<typeof setTimeout> | undefined;
      let pendingResetEvent: Event | null = null;
      let deferredBlurCommit: (() => void) | null = null;

      const discardDeferredBlur = () => {
        deferredBlurCommit = null;
      };

      const cancelPendingReset = () => {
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
          const input = inputRef.current;
          if (input) {
            input.value = formatNumberInputValue(
              latestControlledValueRef.current
            );
          }
        } else {
          setValueState(defaultValue);
        }
        return true;
      };

      cancelPendingResetRef.current = cancelPendingReset;
      discardDeferredBlurRef.current = discardDeferredBlur;
      flushPendingResetRef.current = flushPendingReset;
      deferBlurIfResetDispatchingRef.current = deferBlurIfResetDispatching;

      const handleReset = (event: Event) => {
        cancelPendingReset();
        pendingResetEvent = event;
        pendingResetTimer = setTimeout(flushPendingReset, 0);
      };
      form.addEventListener('reset', handleReset, true);
      return () => {
        cancelled = true;
        cancelPendingReset();
        cancelPendingResetRef.current = () => {};
        discardDeferredBlurRef.current = () => {};
        flushPendingResetRef.current = () => false;
        deferBlurIfResetDispatchingRef.current = () => false;
        form.removeEventListener('reset', handleReset, true);
      };
    }, [defaultValue, isControlled, setValueState]);

    const Component = as as ElementType;
    const hasRootClass =
      typeof className === 'string' &&
      className.split(/\s+/).includes(NUMBER_INPUT_CLASS_NAME);
    const mergedClassName = className
      ? hasRootClass
        ? className
        : `${NUMBER_INPUT_CLASS_NAME} ${className}`
      : NUMBER_INPUT_CLASS_NAME;

    const buttonVariant = variant === 'flat' ? 'flat' : 'raised';
    const inputValue =
      valueDerived === undefined || Number.isNaN(valueDerived)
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
          width: width !== undefined ? getSize(width) : 'auto'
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
            id={id}
            max={max}
            min={min}
            name={name}
            onBlur={onBlur}
            onChange={disabled ? undefined : handleInputChange}
            onKeyDown={disabled ? undefined : handleInputKeyDown}
            readOnly={readOnly}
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
            aria-label={NUMBER_INPUT_DEFAULT_INCREMENT_LABEL}
            className={NUMBER_INPUT_CLASS_NAMES.button}
            data-number-input-action='increment'
            data-testid='increment'
            type='button'
            variant={buttonVariant}
            disabled={disabled || readOnly}
            onClick={stepUp}
          >
            <span
              className={`${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconUp}`}
              aria-hidden='true'
            />
          </Button>
          <Button
            aria-label={NUMBER_INPUT_DEFAULT_DECREMENT_LABEL}
            className={NUMBER_INPUT_CLASS_NAMES.button}
            data-number-input-action='decrement'
            data-testid='decrement'
            type='button'
            variant={buttonVariant}
            disabled={disabled || readOnly}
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
