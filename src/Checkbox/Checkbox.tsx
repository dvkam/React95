import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChangeEvent,
  ChangeEventHandler,
  CSSProperties,
  InputHTMLAttributes,
  MouseEvent
} from 'react';

import useForkRef from '../common/hooks/useForkRef';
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
    const [uncontrolledChecked, setUncontrolledChecked] = useState(() =>
      Boolean(defaultChecked)
    );
    const isChecked = isControlled ? Boolean(checked) : uncontrolledChecked;

    const inputRef = useRef<HTMLInputElement>(null);
    const mergedRef = useForkRef(inputRef, ref);

    const latestRef = useRef({
      indeterminate: Boolean(indeterminate),
      isChecked,
      isControlled
    });

    useEffect(() => {
      latestRef.current = {
        indeterminate: Boolean(indeterminate),
        isChecked,
        isControlled
      };
      if (inputRef.current) {
        inputRef.current.indeterminate = Boolean(indeterminate);
      }
    }, [indeterminate, isChecked, isControlled]);

    useEffect(() => {
      const input = inputRef.current;
      const form = input?.form;
      if (!input || !form) {
        return undefined;
      }

      let resetTimer: ReturnType<typeof setTimeout> | undefined;

      const handleReset = (event: Event) => {
        if (resetTimer !== undefined) {
          clearTimeout(resetTimer);
        }
        resetTimer = setTimeout(() => {
          resetTimer = undefined;
          if (event.defaultPrevented) {
            return;
          }
          const currentInput = inputRef.current;
          if (!currentInput) {
            return;
          }
          const latest = latestRef.current;
          if (latest.isControlled) {
            currentInput.checked = latest.isChecked;
          } else {
            setUncontrolledChecked(currentInput.checked);
          }
          currentInput.indeterminate = latest.indeterminate;
        }, 0);
      };

      form.addEventListener('reset', handleReset);
      return () => {
        form.removeEventListener('reset', handleReset);
        if (resetTimer !== undefined) {
          clearTimeout(resetTimer);
        }
      };
    }, [otherProps.form]);

    const handleClick = useCallback(
      (e: MouseEvent<HTMLInputElement>) => {
        if (readOnly) {
          e.preventDefault();
        }
        onClick?.(e);
      },
      [onClick, readOnly]
    );

    const handleChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        if (disabled || readOnly) {
          if (!isControlled) {
            // oxlint-disable-next-line no-param-reassign
            e.target.checked = uncontrolledChecked;
          }
          return;
        }
        if (!isControlled) {
          setUncontrolledChecked(e.target.checked);
        }
        if (indeterminate) {
          // oxlint-disable-next-line no-param-reassign
          e.target.indeterminate = true;
        }
        onChange(e);
      },
      [
        disabled,
        indeterminate,
        isControlled,
        onChange,
        readOnly,
        uncontrolledChecked
      ]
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
