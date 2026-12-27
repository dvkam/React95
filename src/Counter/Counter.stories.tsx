import type { Meta } from '@storybook/react-vite';
import { useState, useSyncExternalStore } from 'react';
import { Button, Counter, Frame } from 'react95';
import styled from 'styled-components';

const Wrapper = styled.div`
  padding: 5rem;
  background: ${({ theme }) => theme.desktopBackground};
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

const narrowQuery = '(max-width: 600px)';

function subscribeNarrow(callback: () => void) {
  if (
    typeof window === 'undefined' ||
    typeof (window as { matchMedia?: unknown }).matchMedia !== 'function'
  ) {
    return () => undefined;
  }
  const mediaQuery = window.matchMedia(narrowQuery);
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
}

function getIsNarrow() {
  if (
    typeof window === 'undefined' ||
    typeof (window as { matchMedia?: unknown }).matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia(narrowQuery).matches;
}

export default {
  title: 'Other/Counter',
  component: Counter,
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as Meta<typeof Counter>;

export function Default() {
  const [count, setCount] = useState(13);
  const isNarrow = useSyncExternalStore(
    subscribeNarrow,
    getIsNarrow,
    () => false
  );
  const handleClick = () => setCount(count + 1);
  return (
    <Frame className='wrapper'>
      <Counter value={123456789} minLength={11} size={isNarrow ? 'sm' : 'lg'} />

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
