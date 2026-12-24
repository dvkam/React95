import React from 'react';
import type { Meta } from '@storybook/react-vite';
import { AppBar, Button, Handle, Toolbar } from 'react95';
import styled from 'styled-components';

const Wrapper = styled.div`
  padding: 5rem;
  background: ${({ theme }) => theme.desktopBackground};
`;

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
  decorators: [story => <Wrapper>{story()}</Wrapper>]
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
