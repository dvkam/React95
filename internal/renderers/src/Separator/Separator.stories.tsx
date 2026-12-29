import type { Meta } from '@storybook/react-vite';
import { MenuList, MenuListItem, Separator } from 'kit95';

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
  parameters: { exampleSurface: 'desktop' }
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
