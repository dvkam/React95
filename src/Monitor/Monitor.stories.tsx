import type { Meta } from '@storybook/react-vite';
import { Monitor } from 'kit95';

export default {
  title: 'Other/Monitor',
  component: Monitor,
  parameters: { exampleSurface: 'desktop' }
} as Meta<typeof Monitor>;

export function Default() {
  return <Monitor backgroundStyles={{ background: 'blue' }} />;
}

Default.story = {
  name: 'default'
};
