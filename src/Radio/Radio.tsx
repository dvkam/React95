import { forwardRef } from 'react';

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

const Radio = forwardRef<HTMLInputElement, RadioProps>(
  (
    {
      checked,
      className,
      disabled = false,
      label = '',
      onChange,
      readOnly,
      style,
      variant = 'default',
      ...props
    },
    ref
  ) => (
    <StyledLabel
      className={mergeClassName(RADIO_CLASS_NAME, className)}
      data-variant={variant}
      disabled={disabled}
      style={style}
    >
      <StyledInput
        {...props}
        checked={checked}
        disabled={disabled}
        onChange={disabled ? undefined : onChange}
        readOnly={readOnly ?? disabled}
        ref={ref}
        type='radio'
      />
      <span className='kit95-radio__box' role='presentation'>
        {checked && (
          <span className='kit95-radio__mark' data-testid='checkmarkIcon' />
        )}
      </span>
      {label !== '' && <LabelText>{label}</LabelText>}
    </StyledLabel>
  )
);

Radio.displayName = 'Radio';

export { Radio, type RadioProps };
