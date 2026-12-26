import { forwardRef } from 'react';
import { css } from 'styled-components';
import styled from '../common/styled';
import type { Theme } from '../types';

import {
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox as StandaloneGroupBox,
  type GroupBoxProps
} from './GroupBox.standalone';

const THEME_CSS_VARS = [
  ['--react95-border-lightest', 'borderLightest'],
  ['--react95-border-dark', 'borderDark'],
  ['--react95-flat-dark', 'flatDark'],
  ['--react95-material', 'material'],
  ['--react95-canvas', 'canvas'],
  ['--react95-material-text', 'materialText'],
  ['--react95-material-text-disabled', 'materialTextDisabled'],
  ['--react95-material-text-disabled-shadow', 'materialTextDisabledShadow']
] as const;

const getThemeCssVars = (theme: Theme | undefined) => {
  if (!theme || theme.name === 'cssVars') {
    return '';
  }

  return THEME_CSS_VARS.flatMap(([cssVar, token]) => {
    const value = theme[token];
    if (typeof value !== 'string' || value.includes(`var(${cssVar}`)) {
      return [];
    }
    return [`${cssVar}: ${value};`];
  }).join('\n');
};

const StyledGroupBox = styled(StandaloneGroupBox)`
  ${({ theme }) => {
    const declarations = getThemeCssVars(theme);
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}

  &:where(.${GROUP_BOX_CLASS_NAME}) {
    position: relative;
    box-sizing: border-box;
    margin: 8px 0 0;
    padding: 16px;
    border: 2px solid var(--react95-border-lightest, #fefefe);
    box-shadow:
      -1px -1px 0 1px var(--react95-border-dark, #848584),
      inset -1px -1px 0 1px var(--react95-border-dark, #848584);
    font-size: 1rem;
    color: var(--react95-material-text, #0a0a0a);
  }

  &:where([data-variant='flat']) {
    border-color: var(--react95-flat-dark, #9e9e9e);
    box-shadow: none;
  }

  &:where(:disabled, [data-disabled], [aria-disabled='true']) {
    -webkit-text-fill-color: var(--react95-material-text-disabled, #848584);
    color: var(--react95-material-text-disabled, #848584);
    text-shadow: 1px 1px var(--react95-material-text-disabled-shadow, #fefefe);
  }

  & > :where(legend, .${GROUP_BOX_LEGEND_CLASS_NAME}) {
    display: flex;
    box-sizing: border-box;
    position: absolute;
    top: 0;
    left: 8px;
    transform: translateY(calc(-50% - 2px));
    padding: 0 8px;
    border: 0;
    font-size: 1rem;
    background: var(--react95-material, #c6c6c6);
  }

  &:where([data-variant='flat'])
  > :where(legend, .${GROUP_BOX_LEGEND_CLASS_NAME}) {
    background: var(--react95-canvas, #ffffff);
  }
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
