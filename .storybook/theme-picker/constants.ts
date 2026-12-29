import themes from '../../packages/kit95/src/common/themes';

export const THEMES_ID = 'storybook/themes';
export const THEMES_PANEL_ID = `${THEMES_ID}/panel`;
export const DEFAULT_THEME_NAME = 'original';

export function themeFor(value: unknown) {
  return typeof value === 'string' && Object.hasOwn(themes, value)
    ? themes[value as keyof typeof themes]
    : themes[DEFAULT_THEME_NAME];
}
