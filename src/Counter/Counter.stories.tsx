import type { Meta } from '@storybook/react-vite';
import { Button, Counter, Frame } from 'kit95';
import { useState } from 'react';
import styled from 'styled-components';

const Wrapper = styled.div`
  padding: 5rem;
  background: ${({ theme }) => theme.desktopBackground};
  @media (max-width: 640px) {
    .long-counter {
      --kit95-counter-pixel: 1px;
    }
  }
  .counter-wrapper {
    display: flex;
    margin-top: 1rem;
  }
  .counter-wrapper button {
    margin-left: 0.5rem;
    height: 51px;
  }
  .wrapper {
    padding: 1rem;
    max-width: 100%;
    box-sizing: border-box;
  }
`;

export default {
  title: 'Other/Counter',
  component: Counter,
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as Meta<typeof Counter>;

export function Default() {
  const [count, setCount] = useState(13);
  const handleClick = () => setCount(count + 1);
  return (
    <Frame className='wrapper'>
      <Counter
        className='long-counter'
        value={123456789}
        minLength={11}
        size='lg'
      />

      <div className='counter-wrapper'>
        <Counter value={count} minLength={3} />
        <Button onClick={handleClick}>Click!</Button>
      </div>
    </Frame>
  );
}

Default.story = {
  name: 'default'
};
