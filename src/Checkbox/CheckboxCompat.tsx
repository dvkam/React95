import { createScopedCompat } from '../common/compat';
import type { ThemeColorKey } from '../common/themes/css';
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

const Checkbox = /* @__PURE__ */ createScopedCompat<
  HTMLInputElement,
  CheckboxProps
>({
  Component: BaseCheckbox,
  rawCss: checkboxCss,
  className: CHECKBOX_CLASS_NAME,
  themeKeys: CHECKBOX_THEME_KEYS,
  displayName: 'Checkbox'
});

export { CHECKBOX_CLASS_NAME, Checkbox, type CheckboxProps };
