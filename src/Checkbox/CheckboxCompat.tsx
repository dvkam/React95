import { forwardRef } from 'react';

import { themeToCssVarDeclarations } from '../common/compat';
import styled from '../common/styled';
import type { ThemeColorKey } from '../common/themes/css';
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

const StyledCheckboxBridge = /* @__PURE__ */ styled(BaseCheckbox)`
  ${({ theme }) =>
    themeToCssVarDeclarations(theme as Partial<Theme>, CHECKBOX_THEME_KEYS)}
`;

const Checkbox = /* @__PURE__ */ forwardRef<HTMLInputElement, CheckboxProps>(
  (props, ref) => (
    <>
      <style href='react95-checkbox' precedence='default'>
        {checkboxCss}
      </style>
      <StyledCheckboxBridge {...props} ref={ref} />
    </>
  )
);

Checkbox.displayName = 'Checkbox';

export { CHECKBOX_CLASS_NAME, Checkbox, type CheckboxProps };
