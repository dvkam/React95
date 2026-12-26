import { forwardRef } from 'react';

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
      return typeof value === 'string' && !referencesCssVar(value, cssVar)
        ? [`${cssVar}: ${value};`]
        : [];
    })
    .join('\n');
}

const StyledWindowBridge = styled(BaseWindow)`
  ${({ theme }) => themeToCssVarDeclarations(theme, WINDOW_THEME_KEYS)}
`;

const StyledWindowHeaderBridge = styled(BaseWindowHeader)`
  ${({ theme }) => themeToCssVarDeclarations(theme, WINDOW_HEADER_THEME_KEYS)}
`;

const Window = forwardRef<HTMLDivElement, WindowProps>(
  ({ as, ...props }, ref) => (
    <>
      <style href='react95-window' precedence='default'>
        {windowCss}
      </style>
      <StyledWindowBridge {...props} forwardedAs={as} ref={ref} />
    </>
  )
);

Window.displayName = 'Window';

const WindowHeader = forwardRef<HTMLDivElement, WindowHeaderProps>(
  ({ as, ...props }, ref) => (
    <>
      <style href='react95-window' precedence='default'>
        {windowCss}
      </style>
      <StyledWindowHeaderBridge {...props} forwardedAs={as} ref={ref} />
    </>
  )
);

WindowHeader.displayName = 'WindowHeader';

const WindowContent = forwardRef<HTMLDivElement, WindowContentProps>(
  (props, ref) => (
    <>
      <style href='react95-window' precedence='default'>
        {windowCss}
      </style>
      <BaseWindowContent {...props} ref={ref} />
    </>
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
