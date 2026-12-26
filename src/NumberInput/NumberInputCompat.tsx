import { forwardRef } from 'react';

import styled from '../common/styled';
import { themeCssVars, type ThemeColorKey } from '../common/themes/css';
import type { Theme } from '../types';
import {
  NumberInput as BaseNumberInput,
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

const StyledNumberInputBridge = styled(BaseNumberInput)`
  ${({ theme }) => themeToNumberInputVars(theme)}
`;

const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  ({ as, ...props }, ref) => (
    <>
      <style href='react95-number-input' precedence='default'>
        {numberInputCss}
      </style>
      <StyledNumberInputBridge
        {...props}
        {...(as ? { forwardedAs: as } : {})}
        ref={ref}
      />
    </>
  )
);

NumberInput.displayName = 'NumberInput';

export { NUMBER_INPUT_CLASS_NAME, NumberInput, type NumberInputProps };
