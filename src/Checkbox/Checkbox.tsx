import { forwardRef, useCallback } from 'react';
import type {
  ChangeEvent,
  ChangeEventHandler,
  CSSProperties,
  InputHTMLAttributes
} from 'react';

import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import { noOp } from '../common/utils';

export const CHECKBOX_CLASS_NAME = 'react95-checkbox';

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
      checked,
      className = '',
      defaultChecked = false,
      disabled = false,
      indeterminate = false,
      label = '',
      onChange = noOp,
      style = {},
      value,
      variant = 'default',
      ...otherProps
    },
    ref
  ) => {
    const [state, setState] = useControlledOrUncontrolled({
      defaultValue: defaultChecked,
      onChange,
      readOnly: otherProps.readOnly ?? disabled,
      value: checked
    });

    const handleChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        const newState = e.target.checked;
        setState(newState);
        onChange(e);
      },
      [onChange, setState]
    );

    const mergedClassName = className
      ? `${CHECKBOX_CLASS_NAME} ${className}`
      : CHECKBOX_CLASS_NAME;

    const hasLabel = label !== '' && label !== undefined && label !== null;

    let icon = null;
    if (indeterminate) {
      icon = (
        <span
          className={`${CHECKBOX_CLASS_NAME}__indeterminate`}
          data-testid='indeterminateIcon'
        />
      );
    } else if (state) {
      icon = (
        <span
          className={`${CHECKBOX_CLASS_NAME}__checkmark`}
          data-testid='checkmarkIcon'
        />
      );
    }

    return (
      <label
        className={mergedClassName}
        data-disabled={disabled ? '' : undefined}
        data-indeterminate={indeterminate ? '' : undefined}
        data-variant={variant}
        style={style}
      >
        <input
          className={`${CHECKBOX_CLASS_NAME}__input`}
          disabled={disabled}
          onChange={disabled ? undefined : handleChange}
          readOnly={disabled}
          type='checkbox'
          value={value}
          checked={state}
          data-indeterminate={indeterminate}
          ref={ref}
          {...otherProps}
        />
        <div className={`${CHECKBOX_CLASS_NAME}__box`} role='presentation'>
          {icon}
        </div>
        {hasLabel && (
          <span className={`${CHECKBOX_CLASS_NAME}__label`}>{label}</span>
        )}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';

export { Checkbox, type CheckboxProps };
