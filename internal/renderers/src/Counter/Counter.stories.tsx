import type { Meta } from '@storybook/react-vite';
import { Button, Counter, Frame } from 'kit95';
import { useState } from 'react';

export default {
  title: 'Other/Counter',
  component: Counter,
  parameters: { exampleSurface: 'desktop', example: 'counter' }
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
        <Button onClick={handleClick}>Add one</Button>
      </div>
    </Frame>
  );
}

Default.story = {
  name: 'default'
};
