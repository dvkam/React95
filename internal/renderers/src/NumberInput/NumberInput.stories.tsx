import type { Meta } from '@storybook/react-vite';
import { ScrollView, NumberInput } from 'kit95';

export default {
  title: 'Controls/NumberInput',
  component: NumberInput,
  parameters: { exampleSurface: 'material', example: 'number-input' }
} as Meta<typeof NumberInput>;

export function Default() {
  return (
    <>
      <NumberInput
        aria-label='Quantity'
        defaultValue={3}
        step={1.5}
        min={1.5}
        max={9}
        width={130}
      />
      <br />
      <NumberInput aria-label='Year' defaultValue={1995} width={130} />
      <br />
      <NumberInput
        disabled
        aria-label='Disabled year'
        defaultValue={2020}
        width={130}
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
      <p>Use the flat variant on light backgrounds.</p>
      <NumberInput
        variant='flat'
        aria-label='Quantity'
        defaultValue={1.5}
        min={0}
        max={9}
        width='130px'
      />
      <br />
      <NumberInput
        variant='flat'
        aria-label='Year'
        defaultValue={1995}
        width='130px'
      />
      <br />
      <NumberInput
        variant='flat'
        disabled
        aria-label='Disabled year'
        defaultValue={2020}
        width='130px'
      />
    </ScrollView>
  );
}

Flat.story = {
  name: 'flat'
};
