import { createScopedCompat } from '../common/compat';
import type { ThemeColorKey } from '../common/themes/css';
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

const NumberInput = /* @__PURE__ */ createScopedCompat<
  HTMLInputElement,
  NumberInputProps
>({
  Component: StandaloneNumberInput,
  rawCss: numberInputCss,
  className: NUMBER_INPUT_CLASS_NAME,
  themeKeys: NUMBER_INPUT_THEME_KEYS,
  displayName: 'NumberInput'
});

export { NUMBER_INPUT_CLASS_NAME, NumberInput, type NumberInputProps };
