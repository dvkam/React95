import { forwardRef } from 'react';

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

const StyledAnchorBridge = styled(BaseAnchor)`
  ${({ theme }) => themeToAnchorVars(theme)}
`;

const Anchor = forwardRef<HTMLAnchorElement, AnchorProps>(
  ({ as, ...props }, ref) => (
    <>
      <style href='react95-anchor' precedence='default'>
        {anchorCss}
      </style>
      <StyledAnchorBridge
        {...props}
        forwardedAs={as as React.ElementType | undefined}
        ref={ref}
      />
    </>
  )
);

Anchor.displayName = 'Anchor';

export { ANCHOR_CLASS_NAME, Anchor, type AnchorProps };
