import type { Meta } from '@storybook/react-vite';
import { Frame } from 'kit95';

export default {
  title: 'Layout/Frame',
  component: Frame,
  parameters: { exampleSurface: 'material' }
} as Meta<typeof Frame>;

export function Default() {
  return (
    <Frame
      variant='outside'
      shadow
      style={{
        padding: '0.5rem',
        lineHeight: '1.5',
        width: '100%',
        maxWidth: 600,
        boxSizing: 'border-box'
      }}
    >
      <p style={{ padding: '0.5rem' }}>
        The outside frame puts the highlight one pixel inside the border.
      </p>
      <Frame variant='inside' style={{ margin: '1rem', padding: '1rem' }}>
        The inside frame puts the highlight on its outer edge.
        <br />
        <Frame
          variant='field'
          style={{
            marginTop: '1rem',
            padding: '1rem',
            height: 200,
            width: 100
          }}
        >
          A field frames the content area.
        </Frame>
      </Frame>
      <Frame
        variant='well'
        style={{ marginTop: '1rem', padding: '0.1rem 0.25rem', width: '100%' }}
      >
        A well makes a recessed status bar.
      </Frame>
    </Frame>
  );
}

Default.story = {
  name: 'default'
};
