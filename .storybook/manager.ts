import './manager.css';

import React from 'react';
import { addons, types } from 'storybook/manager-api';
import theme from './theme';
import { THEMES_ID, THEMES_PANEL_ID } from './theme-picker/constants';
import { ThemeList } from './theme-picker/ThemeList';

addons.setConfig({
  theme
});

addons.register(THEMES_ID, () => {
  addons.add(THEMES_PANEL_ID, {
    type: types.PANEL,
    title: 'Themes',
    render: ({ active }) => React.createElement(ThemeList, { active })
  });
});
