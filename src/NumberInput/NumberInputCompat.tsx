import { forwardRef } from 'react';
import { css } from 'styled-components';

import styled from '../common/styled';
import { themeCssVars, type ThemeColorKey } from '../common/themes/css';
import type { Theme } from '../types';
import {
  NumberInput as StandaloneNumberInput,
  NUMBER_INPUT_CLASS_NAME,
  type NumberInputProps
} from './NumberInput';
import numberInputCss from './NumberInput.css?raw';

const NUMBER_INPUT_THEME_KEYS: readonly ThemeColorKey[] = [
  'borderDark',
  'borderDarkest',
  'borderLight',
  'borderLightest',
  'canvas',
  'canvasText',
  'flatDark',
  'flatLight',
  'material',
  'materialText',
  'materialTextDisabled',
  'materialTextDisabledShadow'
];

const scopedNumberInputCss =
  typeof numberInputCss === 'string'
    ? numberInputCss.replace(/\.react95-number-input(?![\w-])/g, '&')
    : '';

function referencesCssVar(value: string, cssVar: string): boolean {
  const escaped = cssVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`var\\(\\s*${escaped}(?=\\s*[,)])`).test(value);
}

function themeToNumberInputVars(theme: Partial<Theme> | undefined): string {
  if (!theme) {
    return '';
  }

  return NUMBER_INPUT_THEME_KEYS.flatMap(key => {
    const cssVar = themeCssVars[key];
    const value = theme[key];
    return typeof value === 'string' && !referencesCssVar(value, cssVar)
      ? [`${cssVar}: ${value};`]
      : [];
  }).join('\n');
}

const BaseStyledNumberInput = styled(StandaloneNumberInput)`
  ${scopedNumberInputCss}
`;

// Non-styled boundary prevents styled-components from folding
// BaseStyledNumberInput into StyledNumberInput, so the shared base rules are
// injected once globally instead of duplicated for every ThemeProvider theme.
const BaseNumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  ({ as, ...props }, ref) => (
    <BaseStyledNumberInput
      {...props}
      {...(as ? { forwardedAs: as } : {})}
      ref={ref}
    />
  )
);

const StyledNumberInput = styled(BaseNumberInput)`
  ${({ theme }) => {
    const declarations = themeToNumberInputVars(theme as Partial<Theme>);
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}
`;

const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  ({ as, ...props }, ref) => (
    <StyledNumberInput
      {...props}
      {...(as ? { forwardedAs: as } : {})}
      ref={ref}
    />
  )
);

NumberInput.displayName = 'NumberInput';

export { NUMBER_INPUT_CLASS_NAME, NumberInput, type NumberInputProps };
