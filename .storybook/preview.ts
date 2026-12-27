import type { Preview } from '@storybook/react-vite';

import '../src/Anchor/Anchor.css';
import '../src/NumberInput/NumberInput.css';
import '../src/Button/Button.css';
import '../src/Window/Window.css';
import '../src/Checkbox/Checkbox.css';
import '../src/ScrollView/ScrollView.css';
import { withGlobalStyle } from './decorators/withGlobalStyle';
import { withThemesProvider } from './theme-picker/ThemeProvider';

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withGlobalStyle, withThemesProvider],
  initialGlobals: {
    theme: 'original'
  },
  parameters: {
    layout: 'fullscreen'
  }
};

export default preview;
