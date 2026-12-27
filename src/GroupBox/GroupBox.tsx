import { createScopedCompat } from '../common/compat';
import type { ThemeColorKey } from '../common/themes/css';
import {
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox as StandaloneGroupBox,
  type GroupBoxProps
} from './GroupBox.standalone';

import groupBoxCss from './GroupBox.css?raw';

const GROUP_BOX_THEME_KEYS: readonly ThemeColorKey[] = [
  'borderLightest',
  'borderDark',
  'flatDark',
  'material',
  'canvas',
  'materialText',
  'materialTextDisabled',
  'materialTextDisabledShadow'
];

const GroupBox = /* @__PURE__ */ createScopedCompat<
  HTMLFieldSetElement,
  GroupBoxProps
>({
  Component: StandaloneGroupBox,
  rawCss: groupBoxCss,
  className: GROUP_BOX_CLASS_NAME,
  themeKeys: GROUP_BOX_THEME_KEYS,
  displayName: 'GroupBox'
});

export {
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox,
  type GroupBoxProps
};
