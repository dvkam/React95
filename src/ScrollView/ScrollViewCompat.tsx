import { forwardRef } from 'react';
import { css } from 'styled-components';

import styled from '../common/styled';
import { themeCssVars, type ThemeColorKey } from '../common/themes/css';
import type { Theme } from '../types';
import {
  SCROLL_VIEW_CLASS_NAME,
  SCROLL_VIEW_CONTENT_CLASS_NAME,
  ScrollView as BaseScrollView,
  type ScrollViewProps
} from './ScrollView';
import scrollViewCss from './ScrollView.css?raw';

const SCROLL_VIEW_FRAME_THEME_KEYS: readonly ThemeColorKey[] = [
  'borderDark',
  'borderDarkest',
  'borderLight',
  'borderLightest'
];

const SCROLL_VIEW_THEME_KEYS: readonly ThemeColorKey[] = [
  ...SCROLL_VIEW_FRAME_THEME_KEYS,
  'material',
  'materialText'
];

const contentRuleIndex =
  typeof scrollViewCss === 'string'
    ? scrollViewCss.indexOf('.react95-scrollview-content')
    : -1;

const scopedScrollViewCss =
  typeof scrollViewCss === 'string'
    ? scrollViewCss.replace(/\.react95-scrollview(?![\w-])/g, '&')
    : '';

const scopedScrollViewFrameCss =
  typeof scrollViewCss === 'string'
    ? (contentRuleIndex === -1
        ? scrollViewCss
        : scrollViewCss.slice(0, contentRuleIndex)
      ).replace(/\.react95-scrollview(?![\w-])/g, '&')
    : '';

function referencesCssVar(value: string, cssVar: string): boolean {
  const escaped = cssVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`var\\(\\s*${escaped}(?:\\s*[,)])`).test(value);
}

function themeToScrollViewVars(
  theme: Partial<Theme> | undefined,
  keys: readonly ThemeColorKey[]
): string {
  if (!theme) {
    return '';
  }

  return keys
    .flatMap(key => {
      const cssVar = themeCssVars[key];
      const value = theme[key];
      return typeof value === 'string' && !referencesCssVar(value, cssVar)
        ? [`${cssVar}: ${value};`]
        : [];
    })
    .join('\n');
}

function mergeScrollViewClassName(className: string | undefined): string {
  if (!className) {
    return SCROLL_VIEW_CLASS_NAME;
  }

  return className.split(/\s+/).includes(SCROLL_VIEW_CLASS_NAME)
    ? className
    : `${SCROLL_VIEW_CLASS_NAME} ${className}`;
}

const BaseStyledScrollViewFrame = styled.div`
  ${scopedScrollViewFrameCss}
`;

// Non-styled boundary keeps BaseStyledScrollViewFrame rules injected once
// globally instead of duplicating them for every ThemeProvider theme.
const UnstyledScrollViewFrameBoundary = forwardRef<
  HTMLDivElement,
  ScrollViewProps
>(({ as, className, shadow, ...props }, ref) => (
  <BaseStyledScrollViewFrame
    {...props}
    className={mergeScrollViewClassName(className)}
    data-shadow={shadow ? undefined : 'false'}
    forwardedAs={as as React.ElementType | undefined}
    ref={ref}
  />
));

const StyledScrollViewFrameBridge = styled(UnstyledScrollViewFrameBoundary)`
  ${({ theme }) => {
    const declarations = themeToScrollViewVars(
      theme as Partial<Theme>,
      SCROLL_VIEW_FRAME_THEME_KEYS
    );
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}
`;

const StyledScrollView = forwardRef<HTMLDivElement, ScrollViewProps>(
  ({ as, ...props }, ref) => (
    <StyledScrollViewFrameBridge
      {...props}
      forwardedAs={as as React.ElementType | undefined}
      ref={ref}
    />
  )
);

StyledScrollView.displayName = 'StyledScrollView';

const BaseStyledScrollView = styled(BaseScrollView)`
  ${scopedScrollViewCss}
`;

// Non-styled boundary keeps BaseStyledScrollView rules injected once globally
// instead of duplicating them for every ThemeProvider theme.
const UnstyledScrollViewBoundary = forwardRef<HTMLDivElement, ScrollViewProps>(
  ({ as, ...props }, ref) => (
    <BaseStyledScrollView
      {...props}
      forwardedAs={as as React.ElementType | undefined}
      ref={ref}
    />
  )
);

const StyledScrollViewBridge = styled(UnstyledScrollViewBoundary)`
  ${({ theme }) => {
    const declarations = themeToScrollViewVars(
      theme as Partial<Theme>,
      SCROLL_VIEW_THEME_KEYS
    );
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}
`;

const ScrollView = forwardRef<HTMLDivElement, ScrollViewProps>(
  ({ as, ...props }, ref) => (
    <StyledScrollViewBridge
      {...props}
      forwardedAs={as as React.ElementType | undefined}
      ref={ref}
    />
  )
);

ScrollView.displayName = 'ScrollView';

export {
  SCROLL_VIEW_CLASS_NAME,
  SCROLL_VIEW_CONTENT_CLASS_NAME,
  ScrollView,
  StyledScrollView,
  type ScrollViewProps
};
