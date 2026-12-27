import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProgressBar } from 'kit95';

const meta = {
  title: 'Controls/ProgressBar',
  component: ProgressBar,
  args: { 'aria-label': 'Copying files', value: 45 },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 } }
  }
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Tile: Story = { args: { variant: 'tile' } };
export const HideValue: Story = { args: { hideValue: true } };
