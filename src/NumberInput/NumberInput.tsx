import { forwardRef, useCallback } from 'react';
import type { ChangeEvent, CSSProperties, ElementType } from 'react';

import { Button } from '../Button/Button';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import { clamp, getSize } from '../common/utils';
import type { CommonStyledProps } from '../types';

export const NUMBER_INPUT_CLASS_NAME = 'react95-number-input';

type NumberInputProps = {
  className?: string;
  defaultValue?: number;
  disabled?: boolean;
  max?: number;
  min?: number;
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
      as = 'div',
      className,
      defaultValue,
      disabled = false,
      max,
      min,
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
            className={`${NUMBER_INPUT_CLASS_NAME}__input`}
            disabled={disabled}
            onBlur={onBlur}
            onChange={disabled ? undefined : handleInputChange}
            readOnly={readOnly}
            ref={ref}
            type='number'
            value={inputValue}
          />
        </div>
        <div className={`${NUMBER_INPUT_CLASS_NAME}__buttons`}>
          <Button
            className={`${NUMBER_INPUT_CLASS_NAME}__button`}
            data-testid='increment'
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
            className={`${NUMBER_INPUT_CLASS_NAME}__button`}
            data-testid='decrement'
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
