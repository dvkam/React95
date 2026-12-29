import type { Meta } from '@storybook/react-vite';
import { Hourglass } from 'kit95';

export default {
  title: 'Other/Hourglass',
  component: Hourglass,
  parameters: { exampleSurface: 'desktop' }
} as Meta<typeof Hourglass>;

export function Default() {
  return <Hourglass size={32} style={{ margin: 20 }} />;
}

Default.story = {
  name: 'default'
};
