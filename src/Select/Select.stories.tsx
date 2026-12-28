import type { Meta } from '@storybook/react-vite';
import {
  Button,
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

export function Multiple() {
  const [submitted, setSubmitted] = React.useState<string[]>([]);
  const id = React.useId();
  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        setSubmitted(
          new FormData(event.currentTarget).getAll('paper').map(String)
        );
      }}
      onReset={() => setSubmitted([])}
    >
      <p>
        <label htmlFor={id}>Paper sizes</label>
      </p>
      <SelectNative
        id={id}
        multiple
        name='paper'
        required
        size={6}
        width={220}
        options={[
          { label: 'ISO', options: [{ value: 'A4' }, { value: 'A5' }] },
          {
            label: 'North America',
            options: [{ value: 'Letter' }, { value: 'Legal', disabled: true }]
          }
        ]}
        defaultValue={['A4', 'Letter']}
      />
      <p>
        <Button type='submit'>Apply</Button> <Button type='reset'>Reset</Button>
      </p>
      <output>{submitted.join(', ')}</output>
    </form>
  );
}

export function PrintQuality() {
  const [dpi, setDpi] = React.useState(300);
  return (
    <GroupBox label='Print quality'>
      <Select
        {...choice}
        aria-label='Print quality'
        name='dpi'
        width={240}
        options={[
          { value: 150, label: 'Draft' },
          { value: 300, label: 'Normal' },
          { value: 600, label: 'Fine', disabled: true }
        ]}
        value={dpi}
        formatDisplay={({ label, value }) => (
          <span>
            <strong>{label}</strong> ({value} dpi)
          </span>
        )}
        formatOption={({ label, value, disabled }) => (
          <span>
            {label} ({value} dpi){disabled && ' unavailable'}
          </span>
        )}
        onChange={({ value }) => setDpi(value)}
      />
    </GroupBox>
  );
}
