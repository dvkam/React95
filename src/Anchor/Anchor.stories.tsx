import type { Meta } from '@storybook/react-vite';
import { Anchor } from 'kit95';

export default {
  title: 'Typography/Anchor',
  component: Anchor,
  parameters: { exampleSurface: 'material' }
} as Meta<typeof Anchor>;

export function Default() {
  return (
    <h1>
      Everybody likes{' '}
      <Anchor href='https://expensive.toys' target='_blank'>
        https://expensive.toys
      </Anchor>
    </h1>
  );
}

Default.story = {
  name: 'default'
};
