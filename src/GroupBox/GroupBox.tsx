import { forwardRef } from 'react';
import { css } from 'styled-components';
import styled from '../common/styled';
import { themeCssVars } from '../common/themes/css';
import type { Theme } from '../types';

import groupBoxCss from './GroupBox.css?raw';
import {
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox as StandaloneGroupBox,
  type GroupBoxProps
} from './GroupBox.standalone';

const GROUP_BOX_THEME_KEYS = [
  'borderLightest',
  'borderDark',
  'flatDark',
  'material',
  'canvas',
  'materialText',
  'materialTextDisabled',
  'materialTextDisabledShadow'
] as const;

const scopedGroupBoxCss =
  typeof groupBoxCss === 'string'
    ? groupBoxCss.replace(/\.react95-groupbox(?![\w-])/g, '&')
    : '';

const isSelfReferencingCssVar = (cssVar: string, value: string) =>
  new RegExp(`var\\(\\s*${cssVar}(?:\\s*,|\\s*\\))`).test(value);

const getThemeCssVarOverrides = (theme?: Partial<Theme>) => {
  if (!theme) {
    return '';
  }

  return GROUP_BOX_THEME_KEYS.flatMap(key => {
    const value = theme[key];
    const cssVar = themeCssVars[key];
    if (
      typeof value !== 'string' ||
      value.length === 0 ||
      isSelfReferencingCssVar(cssVar, value)
    ) {
      return [];
    }
    return [`${cssVar}: ${value};`];
  }).join('\n');
};

const BaseStyledGroupBox = styled(StandaloneGroupBox)`
  ${scopedGroupBoxCss}
`;

// Non-styled boundary prevents styled-components from folding BaseStyledGroupBox
// into StyledGroupBox, so the shared base rules are injected once globally
// instead of duplicated for every ThemeProvider theme.
const BaseGroupBox = forwardRef<HTMLFieldSetElement, GroupBoxProps>(
  ({ as, ...otherProps }, ref) => (
    <BaseStyledGroupBox {...otherProps} forwardedAs={as} ref={ref} />
  )
);

const StyledGroupBox = styled(BaseGroupBox)`
  ${({ theme }) => {
    const declarations = getThemeCssVarOverrides(theme as Partial<Theme>);
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}
`;

const GroupBox = forwardRef<HTMLFieldSetElement, GroupBoxProps>(
  ({ as, ...otherProps }, ref) => (
    <StyledGroupBox {...otherProps} forwardedAs={as} ref={ref} />
  )
);

GroupBox.displayName = 'GroupBox';

export {
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox,
  type GroupBoxProps
};
