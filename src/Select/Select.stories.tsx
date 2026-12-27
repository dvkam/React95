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
import styled from 'styled-components';

import { PokemonOptions } from './Select.stories.data';
import type { SelectOption } from './Select.types';

const options = PokemonOptions;

const nativeOptions = options.map(option => ({
  ...option,
  value: String(option.value)
}));

const Wrapper = styled.div`
  background: ${({ theme }) => theme.material};
  padding: 5rem;
  fieldset,
  fieldset {
    margin-bottom: 2rem;
  }
  legend + * {
    margin-bottom: 1rem;
  }
  #default-selects {
    width: 200px;
  }
  #cutout {
    width: 100%;
    max-width: 250px;
    box-sizing: border-box;
  }
  #cutout > div {
    width: 100%;
    padding: 1rem;
    box-sizing: border-box;
    background: ${({ theme }) => theme.canvas};
    & > p {
      margin-bottom: 2rem;
    }
  }
`;

const onChange = <T,>(
  selectedOption: SelectOption<T>,
  changeOptions: { fromEvent: React.SyntheticEvent | Event }
) => console.log(selectedOption, changeOptions.fromEvent);

export default {
  title: 'Controls/Select',
  component: Select,
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as Meta<typeof Select>;

export function Default() {
  return (
    <div id='default-selects'>
      <GroupBox label='default'>
        <Select
          aria-label='Choice'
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
          aria-label='Choice'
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
        <ScrollView id='cutout'>
          <p>
            When you want to use Select on a light background (like scrollable
            content), just use the flat variant:
          </p>
          <GroupBox label='flat' variant='flat'>
            <Select
              aria-label='Choice'
              variant='flat'
              onChange={onChange}
              options={options}
              width='100%'
              menuMaxHeight={160}
            />
            <Select
              aria-label='Choice'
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
      aria-label='Choice'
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
