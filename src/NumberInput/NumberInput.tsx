import { forwardRef, useCallback } from 'react';
import type { ChangeEvent, CSSProperties, ElementType } from 'react';

import { Button } from '../Button/Button';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import { clamp, getSize } from '../common/utils';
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
      readOnly,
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

    const handleInputChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        const newValue = parseFloat(e.target.value);
        setValueState(newValue);
      },
      [setValueState]
    );

    const handleClick = useCallback(
      (delta: number) => {
        const baseValue =
          valueDerived !== undefined && Number.isFinite(valueDerived)
            ? valueDerived
            : 0;
        const newValue = clamp(
          parseFloat((baseValue + delta).toFixed(2)),
          min ?? null,
          max ?? null
        );

        setValueState(newValue);
        onChange?.(newValue);
      },
      [max, min, onChange, setValueState, valueDerived]
    );

    const onBlur = useCallback(() => {
      if (valueDerived !== undefined) {
        onChange?.(valueDerived);
      }
    }, [onChange, valueDerived]);

    const stepUp = useCallback(() => {
      handleClick(step);
    }, [handleClick, step]);

    const stepDown = useCallback(() => {
      handleClick(-step);
    }, [handleClick, step]);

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
            ref={ref}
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
