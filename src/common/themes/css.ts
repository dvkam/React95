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

export const THEME_COLOR_KEYS: readonly ThemeColorKey[] =
  /* @__PURE__ */ Object.freeze([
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

export const themeTokenToCssVar = <K extends ThemeColorKey>(
  key: K
): ThemeCssVarName<K> =>
  `${THEME_CSS_VAR_PREFIX}${key.replace(/[A-Z]/g, '-$&').toLowerCase()}` as ThemeCssVarName<K>;

type ThemeCssVars = { readonly [K in ThemeColorKey]: ThemeCssVarName<K> };

const buildThemeCssVars = () =>
  Object.freeze(
    Object.fromEntries(
      THEME_COLOR_KEYS.map(key => [key, themeTokenToCssVar(key)])
    )
  ) as ThemeCssVars;

export const themeCssVars = /* @__PURE__ */ buildThemeCssVars();

const buildCssVarTheme = (): Readonly<Theme> => {
  const result = { name: 'cssVars' } as Theme;
  for (const key of THEME_COLOR_KEYS) {
    result[key] = `var(${themeCssVars[key]})`;
  }
  return Object.freeze(result);
};

export const cssVarTheme: Readonly<Theme> = /* @__PURE__ */ buildCssVarTheme();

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
