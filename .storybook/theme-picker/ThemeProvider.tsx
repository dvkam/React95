import type { Decorator } from '@storybook/react-vite';
import { ThemeProvider } from 'styled-components';

import themes from '../../src/common/themes/index';
import type { Theme } from '../../src/types';
import { DEFAULT_THEME_NAME } from './constants';

export const withThemesProvider: Decorator = (Story, context) => {
  const requestedTheme =
    typeof context.globals.theme === 'string'
      ? context.globals.theme
      : DEFAULT_THEME_NAME;
  const themeMap: Record<string, Theme> = themes;
  const theme = themeMap[requestedTheme] ?? themes.original;

  return (
    <ThemeProvider theme={theme}>
      <Story />
    </ThemeProvider>
  );
};
