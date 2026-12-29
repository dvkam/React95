import {
  forwardRef,
  type ElementType,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes
} from 'react';

import type { CommonStyledProps } from '../types';
import { mergeClassName } from './layout';

export const size = 20;

export const SWITCH_BASE_CLASS_NAME = 'kit95-switch';
export const SWITCH_INPUT_CLASS_NAME = 'kit95-switch__input';
export const SWITCH_LABEL_TEXT_CLASS_NAME = 'kit95-switch__label';

export type SwitchInputProps = {
  value?: InputHTMLAttributes<HTMLInputElement>['value'] | boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value'> &
  Pick<CommonStyledProps, 'as'>;

export const StyledInput = forwardRef<HTMLInputElement, SwitchInputProps>(
  ({ as = 'input', className, value, ...otherProps }, ref) => {
    const Component = as as ElementType;
    return (
      <Component
        {...otherProps}
        className={mergeClassName(SWITCH_INPUT_CLASS_NAME, className)}
        ref={ref}
        value={typeof value === 'boolean' ? String(value) : value}
      />
    );
  }
);

StyledInput.displayName = 'StyledInput';

export type SwitchLabelProps = {
  $disabled?: boolean;
  as?: ElementType;
  disabled?: boolean;
  'data-disabled'?: string;
} & Omit<HTMLAttributes<HTMLElement>, 'disabled'> &
  Pick<LabelHTMLAttributes<HTMLLabelElement>, 'htmlFor'>;

export const StyledLabel = forwardRef<HTMLElement, SwitchLabelProps>(
  (
    {
      $disabled,
      as = 'label',
      children,
      className,
      'data-disabled': dataDisabled,
      disabled,
      ...otherProps
    },
    ref
  ) => {
    const Component = as;
    const isDisabled = Boolean($disabled ?? disabled);
    const resolvedDataDisabled = dataDisabled ?? (isDisabled ? '' : undefined);

    return (
      <Component
        {...otherProps}
        className={mergeClassName(SWITCH_BASE_CLASS_NAME, className)}
        data-disabled={resolvedDataDisabled}
        ref={ref}
      >
        {children}
      </Component>
    );
  }
);

StyledLabel.displayName = 'StyledLabel';

export type SwitchLabelTextProps = HTMLAttributes<HTMLSpanElement>;

export const LabelText = forwardRef<HTMLSpanElement, SwitchLabelTextProps>(
  ({ children, className, ...otherProps }, ref) => (
    <span
      {...otherProps}
      className={mergeClassName(SWITCH_LABEL_TEXT_CLASS_NAME, className)}
      ref={ref}
    >
      {children}
    </span>
  )
);

LabelText.displayName = 'LabelText';
