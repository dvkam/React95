import { forwardRef, useCallback, useLayoutEffect, useState } from 'react';
import type {
  ChangeEvent,
  ChangeEventHandler,
  CSSProperties,
  InputHTMLAttributes
} from 'react';

import { useChoiceInput } from '../common/hooks/useChoiceInput';
import { observeReset } from '../common/observeReset';
import { noOp } from '../common/utils';

export const CHECKBOX_CLASS_NAME = 'kit95-checkbox';

type CheckboxProps = {
  checked?: boolean;
  className?: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  indeterminate?: boolean;
  label?: number | string;
  name?: string;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  style?: CSSProperties;
  value?: number | string;
  variant?: 'default' | 'flat';
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | 'checked'
  | 'className'
  | 'defaultChecked'
  | 'disabled'
  | 'label'
  | 'name'
  | 'onChange'
  | 'style'
  | 'value'
>;

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      'aria-checked': ariaChecked,
      checked,
      className = '',
      defaultChecked = false,
      disabled = false,
      indeterminate = false,
      label = '',
      onChange = noOp,
      onClick,
      readOnly,
      style = {},
      value,
      variant = 'default',
      ...otherProps
    },
    ref
  ) => {
    const isControlled = checked !== undefined;
    const [uncontrolledChecked, setUncontrolledChecked] = useState(
      () => defaultChecked
    );
    const isChecked = isControlled ? checked : uncontrolledChecked;

    const { inputRef, mergedRef, handleClick } = useChoiceInput(
      ref,
      checked,
      readOnly,
      onClick
    );
    useLayoutEffect(() => {
      const input = inputRef.current;
      if (!input) return undefined;
      input.indeterminate = indeterminate;
      if (isControlled && !indeterminate) return undefined;
      const reset = observeReset(input, () => {
        if (!isControlled) setUncontrolledChecked(input.checked);
        input.indeterminate = indeterminate;
      });
      return () => reset.destroy();
    }, [inputRef, indeterminate, isControlled]);

    const handleChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        if (disabled || readOnly) return;
        if (!isControlled) {
          setUncontrolledChecked(e.target.checked);
        }
        if (indeterminate) {
          // oxlint-disable-next-line no-param-reassign
          e.target.indeterminate = true;
        }
        onChange(e);
      },
      [disabled, indeterminate, isControlled, onChange, readOnly]
    );

    const mergedClassName = className
      ? `${CHECKBOX_CLASS_NAME} ${className}`
      : CHECKBOX_CLASS_NAME;

    const hasLabel = label !== '';

    let icon = null;
    if (indeterminate) {
      icon = (
        <span
          className={`${CHECKBOX_CLASS_NAME}__indeterminate`}
          data-testid='indeterminateIcon'
        />
      );
    } else if (isChecked) {
      icon = (
        <span
          className={`${CHECKBOX_CLASS_NAME}__checkmark`}
          data-testid='checkmarkIcon'
        />
      );
    }

    const inputCheckedProps = isControlled
      ? { checked: isChecked }
      : { defaultChecked };

    return (
      <label
        className={mergedClassName}
        data-disabled={disabled ? '' : undefined}
        data-indeterminate={indeterminate ? '' : undefined}
        data-variant={variant}
        style={style}
      >
        <input
          aria-checked={indeterminate ? 'mixed' : ariaChecked}
          className={`${CHECKBOX_CLASS_NAME}__input`}
          disabled={disabled}
          onChange={disabled ? undefined : handleChange}
          onClick={handleClick}
          readOnly={readOnly ?? disabled}
          type='checkbox'
          value={value}
          data-indeterminate={indeterminate}
          ref={mergedRef}
          {...inputCheckedProps}
          {...otherProps}
        />
        <span className={`${CHECKBOX_CLASS_NAME}__box`} role='presentation'>
          {icon}
        </span>
        {hasLabel && (
          <span className={`${CHECKBOX_CLASS_NAME}__label`}>{label}</span>
        )}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';

export { Checkbox, type CheckboxProps };
