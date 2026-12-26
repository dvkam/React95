import { forwardRef } from 'react';
import { css } from 'styled-components';

import styled from '../common/styled';
import { themeCssVars, type ThemeColorKey } from '../common/themes/css';
import type { Theme } from '../types';
import {
  WINDOW_CLASS_NAME,
  WINDOW_CONTENT_CLASS_NAME,
  WINDOW_HEADER_CLASS_NAME,
  WINDOW_RESIZE_HANDLE_CLASS_NAME,
  Window as BaseWindow,
  WindowContent as BaseWindowContent,
  WindowHeader as BaseWindowHeader,
  type WindowContentProps,
  type WindowHeaderProps,
  type WindowProps
} from './Window';
import windowCss from './Window.css?raw';

const WINDOW_THEME_KEYS: readonly ThemeColorKey[] = [
  'borderDark',
  'borderDarkest',
  'borderLight',
  'borderLightest',
  'material',
  'materialText'
];

const WINDOW_HEADER_THEME_KEYS: readonly ThemeColorKey[] = [
  'headerBackground',
  'headerNotActiveBackground',
  'headerNotActiveText',
  'headerText',
  'material'
];

function extractComponentCss(
  rawCss: string,
  matchRule: (selector: string) => boolean,
  selfSelector: RegExp
): string {
  if (typeof rawCss !== 'string') {
    return '';
  }

  return Array.from(rawCss.matchAll(/([^{}]+)\{([^{}]*)\}/g))
    .flatMap(([, selector = '', body = '']) => {
      const trimmed = selector.trim();
      return matchRule(trimmed)
        ? [`${trimmed.replace(selfSelector, '&')} {${body}}`]
        : [];
    })
    .join('\n');
}

const scopedWindowCss = extractComponentCss(
  windowCss,
  selector =>
    selector.startsWith('.react95-window') &&
    !selector.startsWith('.react95-window-header') &&
    !selector.startsWith('.react95-window-content'),
  /\.react95-window(?![\w-])/g
);

const scopedWindowHeaderCss = extractComponentCss(
  windowCss,
  selector => selector.startsWith('.react95-window-header'),
  /\.react95-window-header(?![\w-])/g
);

const scopedWindowContentCss = extractComponentCss(
  windowCss,
  selector => selector.startsWith('.react95-window-content'),
  /\.react95-window-content(?![\w-])/g
);

function referencesCssVar(value: string, cssVar: string): boolean {
  const escaped = cssVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`var\\(\\s*${escaped}(?:\\s*[,)])`).test(value);
}

function themeToCssVarDeclarations(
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
      return typeof value === 'string' &&
        value.length > 0 &&
        !referencesCssVar(value, cssVar)
        ? [`${cssVar}: ${value};`]
        : [];
    })
    .join('\n');
}

const BaseStyledWindow = styled(BaseWindow)`
  ${scopedWindowCss}
`;

// Non-styled boundary prevents styled-components from folding BaseStyledWindow
// into StyledWindowBridge, so the shared base rules are injected once globally
// instead of duplicated for every ThemeProvider theme.
const BaseWindowLayer = forwardRef<HTMLDivElement, WindowProps>(
  ({ as, ...props }, ref) => (
    <BaseStyledWindow {...props} forwardedAs={as} ref={ref} />
  )
);

const StyledWindowBridge = styled(BaseWindowLayer)`
  ${({ theme }) => {
    const declarations = themeToCssVarDeclarations(theme, WINDOW_THEME_KEYS);
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}
`;

const BaseStyledWindowHeader = styled(BaseWindowHeader)`
  ${scopedWindowHeaderCss}
`;

const BaseWindowHeaderLayer = forwardRef<HTMLDivElement, WindowHeaderProps>(
  ({ as, ...props }, ref) => (
    <BaseStyledWindowHeader {...props} forwardedAs={as} ref={ref} />
  )
);

const StyledWindowHeaderBridge = styled(BaseWindowHeaderLayer)`
  ${({ theme }) => {
    const declarations = themeToCssVarDeclarations(
      theme,
      WINDOW_HEADER_THEME_KEYS
    );
    return declarations
      ? css`
          ${declarations}
        `
      : '';
  }}
`;

const BaseStyledWindowContent = styled(BaseWindowContent)`
  ${scopedWindowContentCss}
`;

const Window = forwardRef<HTMLDivElement, WindowProps>(
  ({ as, ...props }, ref) => (
    <StyledWindowBridge {...props} forwardedAs={as} ref={ref} />
  )
);

Window.displayName = 'Window';

const WindowHeader = forwardRef<HTMLDivElement, WindowHeaderProps>(
  ({ as, ...props }, ref) => (
    <StyledWindowHeaderBridge {...props} forwardedAs={as} ref={ref} />
  )
);

WindowHeader.displayName = 'WindowHeader';

const WindowContent = forwardRef<HTMLDivElement, WindowContentProps>(
  ({ as, ...props }, ref) => (
    <BaseStyledWindowContent {...props} forwardedAs={as} ref={ref} />
  )
);

WindowContent.displayName = 'WindowContent';

export {
  WINDOW_CLASS_NAME,
  WINDOW_CONTENT_CLASS_NAME,
  WINDOW_HEADER_CLASS_NAME,
  WINDOW_RESIZE_HANDLE_CLASS_NAME,
  Window,
  WindowContent,
  WindowHeader,
  type WindowContentProps,
  type WindowHeaderProps,
  type WindowProps
};
