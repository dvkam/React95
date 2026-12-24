import React from 'react';
import type { Meta } from '@storybook/react-vite';
import styled from 'styled-components';

import { MenuList, MenuListItem, Separator } from 'react95';

const Wrapper = styled.div`
  padding: 5rem;
  background: ${({ theme }) => theme.desktopBackground};
`;

export default {
  title: 'Layout/Separator',
  component: Separator,
  argTypes: {
    size: {
      control: 'text',
      description:
        'Width or height of the separator (number in px or CSS length)',
      table: {
        type: { summary: 'string | number' },
        defaultValue: { summary: "'100%'" }
      }
    },
    orientation: {
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
      description: 'Separator orientation',
      table: {
        type: { summary: "'horizontal' | 'vertical'" },
        defaultValue: { summary: "'horizontal'" }
      }
    }
  },
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as Meta<typeof Separator>;

export function Default() {
  return (
    <>
      <MenuList>
        <MenuListItem>Item 1</MenuListItem>
        <Separator />
        <MenuListItem>Item 2</MenuListItem>
        <Separator />
        <MenuListItem>Item 3</MenuListItem>
      </MenuList>
      <MenuList inline style={{ margin: 30 }}>
        <MenuListItem>Item 1</MenuListItem>
        <Separator orientation='vertical' size='43px' />
        <MenuListItem>Item 2</MenuListItem>
        <Separator orientation='vertical' size='43px' />
        <MenuListItem>Item 3</MenuListItem>
      </MenuList>
    </>
  );
}

Default.story = {
  name: 'default'
};
