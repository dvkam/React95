import type { Decorator } from '@storybook/react-vite';
import React from 'react';
import { ThemeProvider } from 'styled-components';

import themes from '../../src/common/themes/index';
import { DEFAULT_THEME_NAME } from './constants';

export const withThemesProvider: Decorator = (Story, context) => {
  const requestedTheme =
    typeof context.globals.theme === 'string'
      ? context.globals.theme
      : DEFAULT_THEME_NAME;
  const theme = themes[requestedTheme] ?? themes.original;

  return (
    <ThemeProvider theme={theme}>
      <Story />
    </ThemeProvider>
  );
};
