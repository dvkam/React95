import { forwardRef } from 'react';
import { css } from 'styled-components';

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

const scopedCheckboxCss =
  typeof checkboxCss === 'string'
    ? checkboxCss.replace(/\.react95-checkbox(?![\w-])/g, '&')
    : '';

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

const BaseStyledCheckbox = styled(BaseCheckbox)`
  ${scopedCheckboxCss}
`;

// Non-styled boundary prevents styled-components from folding BaseStyledCheckbox
// into StyledCheckboxBridge, so shared base rules are injected once globally
// instead of duplicated for every ThemeProvider theme.
const UnstyledCheckboxBoundary = forwardRef<HTMLInputElement, CheckboxProps>(
  (props, ref) => <BaseStyledCheckbox {...props} ref={ref} />
);

const StyledCheckboxBridge = styled(UnstyledCheckboxBoundary)`
  ${({ theme }) => {
    const declarations = themeToCheckboxVars(theme as Partial<Theme>);
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}
`;

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>((props, ref) => (
  <StyledCheckboxBridge {...props} ref={ref} />
));

Checkbox.displayName = 'Checkbox';

export { CHECKBOX_CLASS_NAME, Checkbox, type CheckboxProps };
