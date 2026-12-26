import type { Color, Theme } from './types';

export const THEME_CSS_VAR_PREFIX = '--react95-';
export const THEME_ATTRIBUTE = 'data-react95-theme';

export type ThemeColorKey = Exclude<keyof Theme, 'name'>;

type CamelToKebab<S extends string> = S extends `${infer Head}${infer Tail}`
  ? Tail extends Uncapitalize<Tail>
    ? `${Lowercase<Head>}${CamelToKebab<Tail>}`
    : `${Lowercase<Head>}-${CamelToKebab<Tail>}`
  : S;

export type ThemeCssVarName<K extends ThemeColorKey = ThemeColorKey> =
  `--react95-${CamelToKebab<K>}`;

export const THEME_COLOR_KEYS: readonly ThemeColorKey[] = Object.freeze([
  'anchor',
  'anchorVisited',
  'borderDark',
  'borderDarkest',
  'borderLight',
  'borderLightest',
  'canvas',
  'canvasText',
  'canvasTextDisabled',
  'canvasTextDisabledShadow',
  'canvasTextInvert',
  'checkmark',
  'checkmarkDisabled',
  'desktopBackground',
  'flatDark',
  'flatLight',
  'focusSecondary',
  'headerBackground',
  'headerNotActiveBackground',
  'headerNotActiveText',
  'headerText',
  'hoverBackground',
  'material',
  'materialDark',
  'materialText',
  'materialTextDisabled',
  'materialTextDisabledShadow',
  'materialTextInvert',
  'progress',
  'tooltip'
]);

export const themeCssVars: Readonly<{
  [K in ThemeColorKey]: ThemeCssVarName<K>;
}> = Object.freeze({
  anchor: '--react95-anchor',
  anchorVisited: '--react95-anchor-visited',
  borderDark: '--react95-border-dark',
  borderDarkest: '--react95-border-darkest',
  borderLight: '--react95-border-light',
  borderLightest: '--react95-border-lightest',
  canvas: '--react95-canvas',
  canvasText: '--react95-canvas-text',
  canvasTextDisabled: '--react95-canvas-text-disabled',
  canvasTextDisabledShadow: '--react95-canvas-text-disabled-shadow',
  canvasTextInvert: '--react95-canvas-text-invert',
  checkmark: '--react95-checkmark',
  checkmarkDisabled: '--react95-checkmark-disabled',
  desktopBackground: '--react95-desktop-background',
  flatDark: '--react95-flat-dark',
  flatLight: '--react95-flat-light',
  focusSecondary: '--react95-focus-secondary',
  headerBackground: '--react95-header-background',
  headerNotActiveBackground: '--react95-header-not-active-background',
  headerNotActiveText: '--react95-header-not-active-text',
  headerText: '--react95-header-text',
  hoverBackground: '--react95-hover-background',
  material: '--react95-material',
  materialDark: '--react95-material-dark',
  materialText: '--react95-material-text',
  materialTextDisabled: '--react95-material-text-disabled',
  materialTextDisabledShadow: '--react95-material-text-disabled-shadow',
  materialTextInvert: '--react95-material-text-invert',
  progress: '--react95-progress',
  tooltip: '--react95-tooltip'
});

export const themeTokenToCssVar = <K extends ThemeColorKey>(
  key: K
): ThemeCssVarName<K> => themeCssVars[key];

const buildCssVarTheme = (): Readonly<Theme> => {
  const result = { name: 'cssVars' } as Theme;
  for (const key of THEME_COLOR_KEYS) {
    result[key] = `var(${themeCssVars[key]})`;
  }
  return Object.freeze(result);
};

export const cssVarTheme: Readonly<Theme> = buildCssVarTheme();

export const themeToCssVariables = (
  theme: Theme
): Record<ThemeCssVarName, Color> => {
  const result = {} as Record<ThemeCssVarName, Color>;
  for (const key of THEME_COLOR_KEYS) {
    result[themeCssVars[key]] = theme[key];
  }
  return result;
};

export type ThemeToCssOptions = {
  includeRoot?: boolean;
  selector?: string;
};

export type ThemesToCssOptions = {
  defaultTheme?: string;
};

const escapeAttributeValue = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

const themeAttributeSelector = (themeName: string): string =>
  `[${THEME_ATTRIBUTE}="${escapeAttributeValue(themeName)}"]`;

export const themeToCss = (
  theme: Theme,
  options: ThemeToCssOptions = {}
): string => {
  const { includeRoot = true, selector } = options;
  const resolvedSelector =
    selector ??
    (includeRoot
      ? `:where(:root),\n${themeAttributeSelector(theme.name)}`
      : themeAttributeSelector(theme.name));

  const declarations = THEME_COLOR_KEYS.map(
    key => `  ${themeCssVars[key]}: ${theme[key]};`
  ).join('\n');

  return `${resolvedSelector} {\n${declarations}\n}\n`;
};

export const themesToCss = (
  themes: Record<string, Theme>,
  options: ThemesToCssOptions = {}
): string => {
  const { defaultTheme = 'original' } = options;
  const themeNames = Object.keys(themes).sort();
  const hasDefault = Object.prototype.hasOwnProperty.call(themes, defaultTheme);
  const orderedNames = hasDefault
    ? [defaultTheme, ...themeNames.filter(name => name !== defaultTheme)]
    : themeNames;

  return orderedNames
    .map(name => {
      const theme = themes[name];
      if (!theme) {
        return '';
      }
      return themeToCss(theme, {
        includeRoot: hasDefault && name === defaultTheme
      });
    })
    .filter(Boolean)
    .join('\n');
};
