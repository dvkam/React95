import { createScopedCompat } from '../common/compat';
import type { ThemeColorKey } from '../common/themes/css';
import { Radio as BaseRadio, RADIO_CLASS_NAME, type RadioProps } from './Radio';

import radioCss from './Radio.css?raw';

const RADIO_THEME_KEYS: readonly ThemeColorKey[] = [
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

const Radio = /* @__PURE__ */ createScopedCompat<HTMLInputElement, RadioProps>({
  Component: BaseRadio,
  rawCss: radioCss,
  className: RADIO_CLASS_NAME,
  themeKeys: RADIO_THEME_KEYS,
  displayName: 'Radio'
});

export { RADIO_CLASS_NAME, Radio, type RadioProps };
