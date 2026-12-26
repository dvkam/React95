import { forwardRef } from 'react';

import styled from '../common/styled';
import { themeCssVars, type ThemeColorKey } from '../common/themes/css';
import type { Theme } from '../types';
import {
  Checkbox as BaseCheckbox,
  CHECKBOX_CLASS_NAME,
  type CheckboxProps
} from './Checkbox';
import checkboxCss from './Checkbox.css?raw';

const CHECKBOX_THEME_KEYS: readonly ThemeColorKey[] = [
  'borderDark',
  'borderDarkest',
  'borderLight',
  'borderLightest',
  'canvas',
  'checkmark',
  'checkmarkDisabled',
  'flatDark',
  'flatLight',
  'material',
  'materialText',
  'materialTextDisabled',
  'materialTextDisabledShadow',
  'materialTextInvert'
];

function referencesCssVar(value: string, cssVar: string): boolean {
  const escaped = cssVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`var\\(\\s*${escaped}(?:\\s*[,)])`).test(value);
}

function themeToCheckboxVars(theme: Partial<Theme> | undefined): string {
  if (!theme) {
    return '';
  }

  return CHECKBOX_THEME_KEYS.flatMap(key => {
    const cssVar = themeCssVars[key];
    const value = theme[key];
    return typeof value === 'string' && !referencesCssVar(value, cssVar)
      ? [`${cssVar}: ${value};`]
      : [];
  }).join('\n');
}

const StyledCheckboxBridge = styled(BaseCheckbox)`
  ${({ theme }) => themeToCheckboxVars(theme)}
`;

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>((props, ref) => (
  <>
    <style href='react95-checkbox' precedence='default'>
      {checkboxCss}
    </style>
    <StyledCheckboxBridge {...props} ref={ref} />
  </>
));

Checkbox.displayName = 'Checkbox';

export { CHECKBOX_CLASS_NAME, Checkbox, type CheckboxProps };
