import type { Preview } from '@storybook/react-vite';
import { withGlobalStyle } from './decorators/withGlobalStyle';
import { withThemesProvider } from './theme-picker/ThemeProvider';

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withGlobalStyle, withThemesProvider],
  initialGlobals: {
    theme: 'original'
  },
  parameters: {
    layout: 'fullscreen',
    options: {
      storySort: {
        order: [
          'Docs',
          [
            'Welcome to React95',
            'Getting Started',
            'Contributing',
            'Submit your Project'
          ],
          'Controls',
          'Environment',
          'Layout',
          'Typography',
          'Other'
        ]
      }
    }
  }
};

export default preview;
