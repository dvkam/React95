import type { Meta } from '@storybook/react-vite';
import { Avatar } from 'kit95';

export default {
  title: 'Other/Avatar',
  component: Avatar,
  parameters: { exampleSurface: 'material', example: 'avatar' }
} as Meta<typeof Avatar>;

export function Default() {
  return (
    <div style={{ display: 'inline-flex' }}>
      <Avatar size={50} src='./avatar-cat.svg' alt='Cat avatar' />
      <Avatar noBorder size={50} src='./avatar-dog.svg' alt='Dog avatar' />
      <Avatar size={50} style={{ background: 'palevioletred' }}>
        AK
      </Avatar>
      <Avatar square size={50}>
        <span role='img' aria-label='🚀'>
          🚀
        </span>
      </Avatar>
    </div>
  );
}

Default.story = {
  name: 'default'
};
