import { forwardRef, useCallback, useRef } from 'react';
import type { ChangeEvent, CSSProperties, ElementType } from 'react';

import { Button } from '../Button/Button';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import { getSize } from '../common/utils';
import type { CommonStyledProps } from '../types';

export const NUMBER_INPUT_CLASS_NAME = 'react95-number-input';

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
  variant?: 'default' | 'flat';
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
    const [valueDerived, setValueState] = useControlledOrUncontrolled({
      defaultValue,
      onChange,
      readOnly,
      value
    });

    const inputRef = useRef<HTMLInputElement>(null);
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
        const newValue = parseFloat(e.target.value);
        setValueState(newValue);
      },
      [setValueState]
    );

    const handleStep = useCallback(
      (direction: 'up' | 'down') => {
        const input = inputRef.current;
        if (!input) {
          return;
        }

        const previousValue = input.value;
        let nextValue = Number.NaN;
        try {
          if (direction === 'up') {
            input.stepUp();
          } else {
            input.stepDown();
          }
          nextValue = input.valueAsNumber;
        } catch {
          return;
        } finally {
          input.value = previousValue;
        }

        if (Number.isNaN(nextValue)) {
          return;
        }

        setValueState(nextValue);
        onChange?.(nextValue);
      },
      [onChange, setValueState]
    );

    const onBlur = useCallback(() => {
      if (valueDerived !== undefined) {
        onChange?.(valueDerived);
      }
    }, [onChange, valueDerived]);

    const stepUp = useCallback(() => {
      handleStep('up');
    }, [handleStep]);

    const stepDown = useCallback(() => {
      handleStep('down');
    }, [handleStep]);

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
    const inputValue = Number.isNaN(valueDerived) ? '' : valueDerived;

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
          className={`${NUMBER_INPUT_CLASS_NAME}__field`}
          data-testid={variant === 'flat' ? 'variant-flat' : 'variant-default'}
        >
          <input
            aria-describedby={ariaDescribedBy}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            className={`${NUMBER_INPUT_CLASS_NAME}__input`}
            disabled={disabled}
            id={id}
            max={max}
            min={min}
            name={name}
            onBlur={onBlur}
            onChange={disabled ? undefined : handleInputChange}
            readOnly={readOnly}
            ref={mergedRef}
            step={step}
            type='number'
            value={inputValue}
          />
        </div>
        <div className={`${NUMBER_INPUT_CLASS_NAME}__buttons`}>
          <Button
            aria-label='Increment'
            className={`${NUMBER_INPUT_CLASS_NAME}__button`}
            data-testid='increment'
            type='button'
            variant={buttonVariant}
            disabled={disabled || readOnly}
            onClick={stepUp}
          >
            <span
              className={`${NUMBER_INPUT_CLASS_NAME}__icon ${NUMBER_INPUT_CLASS_NAME}__icon--up`}
              aria-hidden='true'
            />
          </Button>
          <Button
            aria-label='Decrement'
            className={`${NUMBER_INPUT_CLASS_NAME}__button`}
            data-testid='decrement'
            type='button'
            variant={buttonVariant}
            disabled={disabled || readOnly}
            onClick={stepDown}
          >
            <span
              className={`${NUMBER_INPUT_CLASS_NAME}__icon ${NUMBER_INPUT_CLASS_NAME}__icon--down`}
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
