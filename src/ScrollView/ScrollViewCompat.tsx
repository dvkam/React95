import { forwardRef } from 'react';
import { css } from 'styled-components';

import {
  createScopedCompat,
  scopeClassCss,
  themeToCssVarDeclarations
} from '../common/compat';
import styled from '../common/styled';
import type { ThemeColorKey } from '../common/themes/css';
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

function mergeScrollViewClassName(className: string | undefined): string {
  if (!className) {
    return SCROLL_VIEW_CLASS_NAME;
  }

  return className.split(/\s+/).includes(SCROLL_VIEW_CLASS_NAME)
    ? className
    : `${SCROLL_VIEW_CLASS_NAME} ${className}`;
}

function createStyledScrollViewFrame() {
  const rawFrameCss =
    typeof scrollViewCss === 'string'
      ? (() => {
          const contentRuleIndex = scrollViewCss.indexOf(
            '.react95-scrollview-content'
          );
          return contentRuleIndex === -1
            ? scrollViewCss
            : scrollViewCss.slice(0, contentRuleIndex);
        })()
      : '';
  const scopedFrameCss = scopeClassCss(rawFrameCss, SCROLL_VIEW_CLASS_NAME);

  const BaseStyledFrame = styled.div`
    ${scopedFrameCss}
  `;

  // Non-styled boundary keeps BaseStyledFrame rules injected once globally
  // instead of duplicating them for every ThemeProvider theme.
  const UnstyledFrameBoundary = forwardRef<HTMLDivElement, ScrollViewProps>(
    ({ as, className, shadow, ...props }, ref) => (
      <BaseStyledFrame
        {...props}
        as={as as React.ElementType | undefined}
        className={mergeScrollViewClassName(className)}
        data-shadow={shadow ? undefined : 'false'}
        ref={ref}
      />
    )
  );

  const StyledFrameBridge = styled(UnstyledFrameBoundary)`
    ${({ theme }) => {
      const declarations = themeToCssVarDeclarations(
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

  const Component = forwardRef<HTMLDivElement, ScrollViewProps>(
    ({ as, ...props }, ref) => (
      <StyledFrameBridge
        {...props}
        forwardedAs={as as React.ElementType | undefined}
        ref={ref}
      />
    )
  );

  Component.displayName = 'StyledScrollView';
  return Component;
}

const StyledScrollView = /* @__PURE__ */ createStyledScrollViewFrame();

const ScrollView = /* @__PURE__ */ createScopedCompat<
  HTMLDivElement,
  ScrollViewProps
>({
  Component: BaseScrollView,
  rawCss: scrollViewCss,
  className: SCROLL_VIEW_CLASS_NAME,
  themeKeys: SCROLL_VIEW_THEME_KEYS,
  displayName: 'ScrollView'
});

export {
  SCROLL_VIEW_CLASS_NAME,
  SCROLL_VIEW_CONTENT_CLASS_NAME,
  ScrollView,
  StyledScrollView,
  type ScrollViewProps
};
