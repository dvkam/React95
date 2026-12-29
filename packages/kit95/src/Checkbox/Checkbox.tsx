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

// React records the edit before the browser finishes or cancels a click.
// Give React the prior value while keeping the native click intact.
function trackChecked(input: HTMLInputElement, checked: boolean) {
  const field = input;
  const attempted = field.checked;
  field.checked = checked;
  if (attempted !== checked)
    Reflect.set(HTMLInputElement.prototype, 'checked', attempted, field);
}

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
      onInput,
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
      let activating = false;
      const restore = () => {
        if (!isControlled) {
          const restored = activating ? !input.checked : input.checked;
          trackChecked(input, restored);
          setUncontrolledChecked(restored);
        }
        input.indeterminate = indeterminate;
      };
      const reset =
        isControlled && !indeterminate
          ? undefined
          : observeReset(input, restore, 'microtask');
      // Scripted clicks can arrive before a reset microtask. The browser
      // already toggled the checkbox by the time the listener runs.
      const activate = (event: Event) => {
        if (input.matches(':disabled')) event.preventDefault();
        activating = true;
        reset?.flush();
        activating = false;
      };
      input.addEventListener('click', activate, true);
      return () => {
        input.removeEventListener('click', activate, true);
        reset?.destroy();
      };
    }, [inputRef, indeterminate, isControlled]);

    const handleChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        if (e.nativeEvent.defaultPrevented) {
          if (!isControlled)
            trackChecked(e.currentTarget, !e.currentTarget.checked);
          return;
        }
        if (readOnly || e.currentTarget.matches(':disabled')) return;
        if (!isControlled) {
          setUncontrolledChecked(e.target.checked);
        }
        if (indeterminate) {
          // oxlint-disable-next-line no-param-reassign
          e.target.indeterminate = true;
        }
        onChange(e);
      },
      [indeterminate, isControlled, onChange, readOnly]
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
          onChange={handleChange}
          onClick={event => {
            if (!event.currentTarget.matches(':disabled')) handleClick(event);
          }}
          onInput={event => {
            if (!readOnly && !event.currentTarget.matches(':disabled'))
              onInput?.(event);
          }}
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
