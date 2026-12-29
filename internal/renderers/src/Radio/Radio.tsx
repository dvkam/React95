import { forwardRef } from 'react';

import { useChoiceInput } from '../common/hooks/useChoiceInput';
import { mergeClassName } from '../common/layout';
import { LabelText, StyledInput, StyledLabel } from '../common/SwitchBase';
import type { CommonStyledProps } from '../types';

export const RADIO_CLASS_NAME = 'kit95-radio';

type RadioProps = {
  label?: string | number;
  value?: string | number | boolean;
  variant?: 'default' | 'flat';
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value'> &
  CommonStyledProps;

// The browser emits input for a new selection, including after .click().
// Dispatching an input event by hand should only notify onInput.
function isSelection(
  event: React.SyntheticEvent<HTMLInputElement>
): event is React.ChangeEvent<HTMLInputElement> {
  return (
    event.isTrusted &&
    event.target === event.currentTarget &&
    event.currentTarget.checked
  );
}

const Radio = forwardRef<HTMLInputElement, RadioProps>(
  (
    {
      checked,
      className,
      disabled = false,
      label = '',
      onChange,
      onClick,
      onInput,
      readOnly,
      style,
      variant = 'default',
      ...props
    },
    ref
  ) => {
    const { inputRef, mergedRef, handleClick } = useChoiceInput(
      ref,
      checked,
      readOnly,
      onClick
    );
    return (
      <StyledLabel
        className={mergeClassName(RADIO_CLASS_NAME, className)}
        data-variant={variant}
        onClickCapture={event => {
          // React skips disabled inputs, including their own click handler.
          if (inputRef.current?.matches(':disabled')) event.preventDefault();
        }}
        disabled={disabled}
        style={style}
      >
        <StyledInput
          {...props}
          checked={checked}
          disabled={disabled}
          onChange={event => {
            if (
              checked !== undefined &&
              !readOnly &&
              !event.nativeEvent.defaultPrevented &&
              !event.currentTarget.matches(':disabled')
            )
              onChange?.(event);
          }}
          onClick={event => {
            if (!event.currentTarget.matches(':disabled')) handleClick(event);
          }}
          onInput={event => {
            if (readOnly || event.currentTarget.matches(':disabled')) return;
            // React checks the group before a canceled click rolls back.
            // Use the browser's confirmation for an uncontrolled choice.
            if (checked === undefined && isSelection(event)) onChange?.(event);
            onInput?.(event);
          }}
          readOnly={readOnly ?? disabled}
          ref={mergedRef}
          type='radio'
        />
        <span className='kit95-radio__box' role='presentation'>
          {checked && (
            <span className='kit95-radio__mark' data-testid='checkmarkIcon' />
          )}
        </span>
        {label !== '' && <LabelText>{label}</LabelText>}
      </StyledLabel>
    );
  }
);

Radio.displayName = 'Radio';

export { Radio, type RadioProps };
