import type { Meta } from '@storybook/react-vite';
import { ScrollView, Window, WindowContent } from 'kit95';

export default {
  title: 'Layout/ScrollView',
  component: ScrollView,
  parameters: { exampleSurface: 'desktop' }
} as Meta<typeof ScrollView>;

export function Default() {
  return (
    <Window style={{ maxWidth: '100%' }}>
      <WindowContent>
        <ScrollView
          style={{
            width: '100%',
            maxWidth: '300px',
            height: '200px',
            boxSizing: 'border-box'
          }}
        >
          <ul aria-label='Components' style={{ width: 400 }}>
            {[
              'AppBar',
              'Avatar',
              'Button',
              'Checkbox',
              'ColorInput',
              'Counter',
              'DatePicker',
              'Frame',
              'GroupBox',
              'Handle',
              'Hourglass',
              'MenuList',
              'Monitor',
              'NumberInput',
              'ProgressBar',
              'Radio',
              'Select',
              'Slider',
              'Table',
              'Tabs',
              'TextInput',
              'Toolbar',
              'Tooltip',
              'TreeView',
              'Window'
            ].map(name => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

Default.story = {
  name: 'default'
};
