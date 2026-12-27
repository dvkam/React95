import type { Meta } from '@storybook/react-vite';
import { ColorInput, ScrollView } from 'kit95';
import styled from 'styled-components';

const Wrapper = styled.div`
  background: ${({ theme }) => theme.material};
  padding: 5rem;
  & > span {
    margin-left: 1rem;
    margin-right: 0.5rem;
  }
  #cutout {
    background: ${({ theme }) => theme.canvas};
    display: inline-block;
  }
  .content {
    padding: 1rem;
    & > div {
      margin: 1rem 0;
    }

    & > div > span {
      margin-right: 0.5rem;
    }
  }
`;

export default {
  title: 'Controls/ColorInput',
  component: ColorInput,
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as Meta<typeof ColorInput>;

export function Default() {
  return (
    <>
      <span>enabled: </span>
      <ColorInput aria-label='Accent' defaultValue='#0000ff' />
      <span>disabled: </span>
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
    <ScrollView id='cutout'>
      <div className='content'>
        <div>
          <span>enabled: </span>
          <ColorInput
            aria-label='Accent'
            variant='flat'
            defaultValue='#0000ff'
          />
        </div>
        <div>
          <span>disabled: </span>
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
