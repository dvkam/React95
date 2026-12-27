import type { Meta } from '@storybook/react-vite';
import { ColorInput, ScrollView } from 'kit95';

export default {
  title: 'Controls/ColorInput',
  component: ColorInput,
  parameters: { exampleSurface: 'material', example: 'color-input' }
} as Meta<typeof ColorInput>;

export function Default() {
  return (
    <>
      <span>Enabled</span>
      <ColorInput aria-label='Accent' defaultValue='#0000ff' />
      <span>Disabled</span>
      <ColorInput
        aria-label='Disabled accent'
        disabled
        defaultValue='#0000ff'
      />
    </>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  return (
    <ScrollView className='example-cutout'>
      <div className='content'>
        <div>
          <span>Enabled</span>
          <ColorInput
            aria-label='Accent'
            variant='flat'
            defaultValue='#0000ff'
          />
        </div>
        <div>
          <span>Disabled</span>
          <ColorInput
            aria-label='Disabled accent'
            variant='flat'
            disabled
            defaultValue='#0000ff'
          />
        </div>
      </div>
    </ScrollView>
  );
}

Flat.story = {
  name: 'flat'
};
