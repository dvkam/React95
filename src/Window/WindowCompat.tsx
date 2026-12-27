import { createScopedCompat } from '../common/compat';
import type { ThemeColorKey } from '../common/themes/css';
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

const Window = /* @__PURE__ */ createScopedCompat<HTMLDivElement, WindowProps>({
  Component: BaseWindow,
  scopedCss: /* @__PURE__ */ extractComponentCss(
    windowCss,
    selector =>
      selector.startsWith('.react95-window') &&
      !selector.startsWith('.react95-window-header') &&
      !selector.startsWith('.react95-window-content'),
    /\.react95-window(?![\w-])/g
  ),
  themeKeys: WINDOW_THEME_KEYS,
  displayName: 'Window'
});

const WindowHeader = /* @__PURE__ */ createScopedCompat<
  HTMLDivElement,
  WindowHeaderProps
>({
  Component: BaseWindowHeader,
  scopedCss: /* @__PURE__ */ extractComponentCss(
    windowCss,
    selector => selector.startsWith('.react95-window-header'),
    /\.react95-window-header(?![\w-])/g
  ),
  themeKeys: WINDOW_HEADER_THEME_KEYS,
  displayName: 'WindowHeader'
});

const WindowContent = /* @__PURE__ */ createScopedCompat<
  HTMLDivElement,
  WindowContentProps
>({
  Component: BaseWindowContent,
  scopedCss: /* @__PURE__ */ extractComponentCss(
    windowCss,
    selector => selector.startsWith('.react95-window-content'),
    /\.react95-window-content(?![\w-])/g
  ),
  displayName: 'WindowContent'
});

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
