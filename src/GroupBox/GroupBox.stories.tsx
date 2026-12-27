import type { Meta } from '@storybook/react-vite';
import { Checkbox, GroupBox, ScrollView, Window, WindowContent } from 'kit95';
import { useState } from 'react';

export default {
  title: 'Controls/GroupBox',
  component: GroupBox,
  parameters: { exampleSurface: 'desktop' }
} as Meta<typeof GroupBox>;

export function Default() {
  return (
    <Window>
      <WindowContent>
        <GroupBox label='Notifications'>
          <Checkbox label='New messages' defaultChecked />
        </GroupBox>
        <br />
        <GroupBox label='Notifications off' disabled>
          <Checkbox label='New messages' defaultChecked />
        </GroupBox>
      </WindowContent>
    </Window>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  return (
    <Window style={{ maxWidth: '100%' }}>
      <WindowContent>
        <ScrollView className='example-cutout'>
          <GroupBox variant='flat' label='Notifications'>
            <Checkbox label='New messages' defaultChecked />
          </GroupBox>
          <br />
          <GroupBox variant='flat' label='Notifications off' disabled>
            <Checkbox label='New messages' defaultChecked />
          </GroupBox>
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

Flat.story = {
  name: 'flat'
};

export function ToggleExample() {
  const [state, setState] = useState(true);
  return (
    <Window>
      <WindowContent>
        <GroupBox
          disabled={state}
          label={
            <Checkbox
              style={{ margin: 0 }}
              label='Enable'
              checked={!state}
              onChange={() => setState(!state)}
            />
          }
        >
          <Checkbox label='New messages' defaultChecked />
        </GroupBox>
      </WindowContent>
    </Window>
  );
}

ToggleExample.story = {
  name: 'toggle example'
};
