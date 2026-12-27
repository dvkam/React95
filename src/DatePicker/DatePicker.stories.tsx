import type { Meta } from '@storybook/react-vite';
import { DatePicker__UNSTABLE } from 'kit95';
import { useState } from 'react';
import styled from 'styled-components';

const Wrapper = styled.div`
  padding: 5rem;
  background: ${({ theme }) => theme.desktopBackground};
  @media (max-width: 600px) {
    & > * {
      margin: 0 !important;
      max-width: 100%;
    }
  }
`;

export default {
  title: 'DatePicker__UNSTABLE',
  component: DatePicker__UNSTABLE,
  tags: ['!dev', '!autodocs'],
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as Meta<typeof DatePicker__UNSTABLE>;

export function Default() {
  const [result, setResult] = useState('');
  return (
    <>
      <DatePicker__UNSTABLE
        date='2024-01-31'
        onAccept={setResult}
        onCancel={() => setResult('Canceled')}
      />
      <output>{result}</output>
    </>
  );
}

Default.story = {
  name: 'default'
};
