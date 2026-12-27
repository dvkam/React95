import type { Decorator } from '@storybook/react-vite';

import { themeFor } from './constants';

function stringParam(value: unknown) {
  return typeof value === 'string' ? value : undefined;
}

export const withTheme: Decorator = (Story, { globals, parameters }) => (
  <div
    className='kit95-example'
    data-kit95-theme={themeFor(globals['theme']).name}
    data-surface={stringParam(parameters['exampleSurface'])}
    data-example={stringParam(parameters['example'])}
  >
    <Story />
  </div>
);
