import { forwardRef } from 'react';
import { css } from 'styled-components';

import styled from '../common/styled';
import { themeCssVars, type ThemeColorKey } from '../common/themes/css';
import type { Theme } from '../types';
import {
  ANCHOR_CLASS_NAME,
  Anchor as BaseAnchor,
  type AnchorProps
} from './Anchor';
import anchorCss from './Anchor.css?raw';

const ANCHOR_THEME_KEYS: readonly ThemeColorKey[] = ['anchor', 'anchorVisited'];

const scopedAnchorCss =
  typeof anchorCss === 'string'
    ? anchorCss.replace(/\.react95-anchor(?![\w-])/g, '&')
    : '';

function referencesCssVar(value: string, cssVar: string): boolean {
  const escaped = cssVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`var\\(\\s*${escaped}(?:\\s*[,)])`).test(value);
}

function themeToAnchorVars(theme: Partial<Theme> | undefined): string {
  if (!theme) {
    return '';
  }

  return ANCHOR_THEME_KEYS.flatMap(key => {
    const cssVar = themeCssVars[key];
    const value = theme[key];
    return typeof value === 'string' && !referencesCssVar(value, cssVar)
      ? [`${cssVar}: ${value};`]
      : [];
  }).join('\n');
}

const BaseStyledAnchor = styled(BaseAnchor)`
  ${scopedAnchorCss}
`;

// Non-styled boundary keeps BaseStyledAnchor rules injected once globally
// instead of duplicating them for every ThemeProvider theme.
const UnstyledAnchorBoundary = forwardRef<HTMLAnchorElement, AnchorProps>(
  ({ as, ...props }, ref) => (
    <BaseStyledAnchor
      {...props}
      forwardedAs={as as React.ElementType | undefined}
      ref={ref}
    />
  )
);

const StyledAnchorBridge = styled(UnstyledAnchorBoundary)`
  ${({ theme }) => {
    const declarations = themeToAnchorVars(theme as Partial<Theme>);
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}
`;

const Anchor = forwardRef<HTMLAnchorElement, AnchorProps>(
  ({ as, ...props }, ref) => (
    <StyledAnchorBridge
      {...props}
      forwardedAs={as as React.ElementType | undefined}
      ref={ref}
    />
  )
);

Anchor.displayName = 'Anchor';

export { ANCHOR_CLASS_NAME, Anchor, type AnchorProps };
