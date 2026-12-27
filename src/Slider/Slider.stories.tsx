import type { Meta } from '@storybook/react-vite';
import { ScrollView, Slider, type SliderOnChangeHandler } from 'kit95';
import React from 'react';

export default {
  title: 'Controls/Slider',
  component: Slider,
  parameters: { exampleSurface: 'material', example: 'slider' }
} as Meta<typeof Slider>;

export function Default() {
  const [state, setState] = React.useState(0);

  const onChange: SliderOnChangeHandler = newValue => setState(newValue);

  return (
    <div className='row'>
      <div className='col'>
        <Slider aria-label='Volume' size='100%' defaultValue={30} />
        <br />
        <Slider
          aria-label='Disabled temperature'
          disabled
          size='100%'
          min={0}
          max={6}
          step={1.5}
          defaultValue={0}
          marks={[
            { value: 0, label: '0°C' },
            { value: 2, label: '2°C' },
            { value: 4, label: '4°C' },
            { value: 6, label: '6°C' }
          ]}
        />
        <br />
        <Slider
          aria-label='Temperature'
          size='100%'
          min={0}
          max={6}
          step={1}
          value={state}
          onChange={onChange}
          marks={[
            { value: 0, label: '0°C' },
            { value: 2, label: '2°C' },
            { value: 4, label: '4°C' },
            { value: 6, label: '6°C' }
          ]}
        />
        <br />
        <Slider
          aria-label='Temperature presets'
          size='100%'
          min={1.35}
          max={6}
          step={null}
          marks={[
            { value: 1.35, label: '1.35°C' },
            { value: 2.75, label: '2.75°C' },
            { value: 6, label: '6°C' }
          ]}
        />
        <br />
      </div>
      <div className='col'>
        <div>
          <Slider
            aria-label='Vertical temperature'
            size='300px'
            min={0}
            max={6}
            step={1}
            defaultValue={0}
            marks={[
              { value: 0, label: '0°C' },
              { value: 2, label: '2°C' },
              { value: 4, label: '4°C' },
              { value: 6, label: '6°C' }
            ]}
            orientation='vertical'
          />
        </div>
      </div>
    </div>
  );
}

Default.story = {
  name: 'default'
};

export function Flat() {
  return (
    <ScrollView className='example-cutout'>
      <p>Use the flat variant on light backgrounds.</p>
      <Slider
        aria-label='Flat temperature'
        variant='flat'
        size='min(300px, calc(100% - 30px))'
        min={0}
        max={6}
        step={1}
        defaultValue={0}
        marks={[
          { value: 0, label: '0°C' },
          { value: 6, label: '6°C' }
        ]}
      />
      <Slider
        aria-label='Disabled flat temperature'
        disabled
        variant='flat'
        size='min(300px, calc(100% - 30px))'
        min={0}
        max={6}
        step={1}
        defaultValue={0}
        marks={[
          { value: 0, label: '0°C' },
          { value: 6, label: '6°C' }
        ]}
      />
    </ScrollView>
  );
}

Flat.story = {
  name: 'flat'
};
