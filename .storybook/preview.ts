import type { Preview } from '@storybook/react-vite';

import '../packages/kit95/src/common/reset.css';
import '../internal/renderers/src/controls.css';
import './preview.css';

import { DEFAULT_THEME_NAME } from './theme-picker/constants';
import { withTheme } from './theme-picker/withTheme';

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withTheme],
  initialGlobals: {
    theme: DEFAULT_THEME_NAME
  },
  parameters: {
    layout: 'fullscreen'
  }
};

export default preview;
