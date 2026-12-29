import type { Meta } from '@storybook/react-vite';
import { AppBar, Button, Handle, Toolbar } from 'kit95';

export default {
  title: 'Controls/Handle',
  component: Handle,
  argTypes: {
    size: {
      control: 'text',
      description: 'Height of the handle (number in px or CSS length)',
      table: {
        type: { summary: 'string | number' },
        defaultValue: { summary: "'100%'" }
      }
    }
  },
  parameters: { exampleSurface: 'desktop' }
} as Meta<typeof Handle>;

export function Default() {
  return (
    <AppBar>
      <Toolbar>
        <Handle size={35} />
        <Button variant='menu'>Edit</Button>
        <Button variant='menu' disabled>
          Save
        </Button>
        <Handle size={35} />
      </Toolbar>
    </AppBar>
  );
}

Default.story = {
  name: 'default'
};
