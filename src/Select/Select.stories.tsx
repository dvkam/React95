import type { Meta } from '@storybook/react-vite';
import {
  GroupBox,
  ScrollView,
  Select,
  SelectNative,
  Window,
  WindowContent
} from 'kit95';
import React from 'react';

import { PokemonOptions } from './Select.stories.data';
import type { SelectOption } from './Select.types';

const options = PokemonOptions;
const choice = { 'aria-label': 'Choice', role: 'combobox' };

const nativeOptions = options.map(option => ({
  ...option,
  value: String(option.value)
}));

const onChange = <T,>(
  selectedOption: SelectOption<T>,
  changeOptions: { fromEvent: React.SyntheticEvent | Event }
) => console.log(selectedOption, changeOptions.fromEvent);

export default {
  title: 'Controls/Select',
  component: Select,
  parameters: { exampleSurface: 'material', example: 'select' }
} as Meta<typeof Select>;

export function Default() {
  return (
    <div className='example-selects'>
      <GroupBox label='default'>
        <Select
          {...choice}
          defaultValue={2}
          options={options}
          menuMaxHeight={160}
          width={160}
          onChange={onChange}
          onOpen={e => console.log('open', e)}
          onClose={e => console.log('close', e)}
          onBlur={e => console.log('blur', e)}
          onFocus={e => console.log('focus', e)}
        />
        <Select
          {...choice}
          disabled
          onChange={onChange}
          defaultValue={2}
          options={options}
          width={160}
          menuMaxHeight={160}
        />
      </GroupBox>
      <GroupBox label='default native'>
        <SelectNative
          aria-label='Native choice'
          onChange={onChange}
          defaultValue='2'
          options={nativeOptions}
          width={160}
          onBlur={() => console.log('native blur')}
          onFocus={() => console.log('native focus')}
        />
        <SelectNative
          aria-label='Native choice'
          disabled
          onChange={onChange}
          width={160}
          defaultValue='2'
          options={nativeOptions}
        />
      </GroupBox>
    </div>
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
          <p>Use the flat variant on light backgrounds.</p>
          <GroupBox label='flat' variant='flat'>
            <Select
              {...choice}
              variant='flat'
              onChange={onChange}
              options={options}
              width='100%'
              menuMaxHeight={160}
            />
            <Select
              {...choice}
              variant='flat'
              disabled
              onChange={onChange}
              options={options}
              width='100%'
            />
          </GroupBox>
          <GroupBox label='flat native' variant='flat'>
            <SelectNative
              aria-label='Native choice'
              variant='flat'
              onChange={onChange}
              options={nativeOptions}
              width='100%'
            />
            <SelectNative
              aria-label='Native choice'
              variant='flat'
              disabled
              onChange={onChange}
              width='100%'
              options={nativeOptions}
            />
          </GroupBox>
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

Flat.story = {
  name: 'flat'
};

export function CustomDisplayFormatting() {
  return (
    <Select
      {...choice}
      formatDisplay={opt => `${opt.label?.toUpperCase()} 👍 👍`}
      onChange={onChange}
      options={options}
      width={220}
    />
  );
}

CustomDisplayFormatting.story = {
  name: 'custom display formatting'
};
