import {
  forwardRef,
  type ElementType,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes
} from 'react';

import { themeCssVars, type ThemeColorKey } from './themes/css';
import type { CommonStyledProps, Theme } from '../types';

export const size = 20;

export const SWITCH_BASE_CLASS_NAME = 'react95-switch';
export const SWITCH_INPUT_CLASS_NAME = 'react95-switch__input';
export const SWITCH_LABEL_TEXT_CLASS_NAME = 'react95-switch__label';

export const SWITCH_BASE_THEME_KEYS: readonly ThemeColorKey[] = [
  'materialText',
  'materialTextDisabled',
  'materialTextDisabledShadow',
  'materialTextInvert'
];

function mergeClassName(baseClassName: string, className?: string): string {
  if (!className) {
    return baseClassName;
  }
  return className.split(/\s+/).includes(baseClassName)
    ? className
    : `${baseClassName} ${className}`;
}

function referencesCssVar(value: string, cssVar: string): boolean {
  const escaped = cssVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`var\\(\\s*${escaped}(?:\\s*[,)])`).test(value);
}

export function scopeSwitchBaseCss(rawCss: unknown): string {
  return typeof rawCss === 'string'
    ? rawCss.replace(/\.react95-switch(?![\w-])/g, '&')
    : '';
}

export function getSwitchBaseThemeVars(
  theme: Partial<Theme> | undefined
): string {
  if (!theme) {
    return '';
  }

  return SWITCH_BASE_THEME_KEYS.flatMap(key => {
    const cssVar = themeCssVars[key];
    const value = theme[key];
    return typeof value === 'string' &&
      value.length > 0 &&
      !referencesCssVar(value, cssVar)
      ? [`${cssVar}: ${value};`]
      : [];
  }).join('\n');
}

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
    const resolvedDataDisabled =
      dataDisabled !== undefined ? dataDisabled : isDisabled ? '' : undefined;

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
