import type { Meta } from '@storybook/react-vite';
import { ScrollView, Window, WindowContent } from 'kit95';
import styled from 'styled-components';

const Wrapper = styled.div`
  padding: 5rem;
  background: ${({ theme }) => theme.desktopBackground};
`;

export default {
  title: 'Layout/ScrollView',
  component: ScrollView,
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as Meta<typeof ScrollView>;

export function Default() {
  return (
    <Window style={{ maxWidth: '100%' }}>
      <WindowContent>
        <ScrollView
          style={{
            width: '100%',
            maxWidth: '300px',
            height: '200px',
            boxSizing: 'border-box'
          }}
        >
          <div>
            <p style={{ width: 400 }}>
              Scroll through the Kit95 component list.
            </p>
            <p>Scroll through the Kit95 component list.</p>
            <p>Scroll through the Kit95 component list.</p>
            <p>Scroll through the Kit95 component list.</p>
            <p>Scroll through the Kit95 component list.</p>
            <p>Scroll through the Kit95 component list.</p>
            <p>Scroll through the Kit95 component list.</p>
            <p>Scroll through the Kit95 component list.</p>
            <p>Scroll through the Kit95 component list.</p>
          </div>
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

Default.story = {
  name: 'default'
};
