import type { Meta } from '@storybook/react-vite';
import {
  Button,
  Frame,
  Toolbar,
  Window,
  WindowContent,
  WindowHeader
} from 'kit95';
import { useState } from 'react';

export default {
  title: 'Environment/Window',
  component: Window,
  subcomponents: { WindowHeader, WindowContent },
  parameters: { exampleSurface: 'desktop', example: 'window' }
} as Meta<typeof Window>;

export function Default() {
  const [mainOpen, setMainOpen] = useState(true);
  const [secondOpen, setSecondOpen] = useState(true);
  const [status, setStatus] = useState('Ready');
  return (
    <>
      {mainOpen ? (
        <Window resizable className='window resize-example'>
          <WindowHeader className='window-title'>
            <span>kit95.exe</span>
            <Button
              aria-label='Close kit95.exe'
              onClick={() => setMainOpen(false)}
            >
              <span className='close-icon' />
            </Button>
          </WindowHeader>
          <Toolbar>
            <Button
              variant='menu'
              size='sm'
              onClick={() => setStatus('File selected')}
            >
              File
            </Button>
            <Button
              variant='menu'
              size='sm'
              onClick={() => setStatus('Edit selected')}
            >
              Edit
            </Button>
            <Button variant='menu' size='sm' disabled>
              Save
            </Button>
          </Toolbar>
          <WindowContent>
            <p>Drag the lower right corner to resize this window.</p>
          </WindowContent>
          <Frame variant='well' className='footer'>
            <output>{status}</output>
          </Frame>
        </Window>
      ) : (
        <Button onClick={() => setMainOpen(true)}>Open kit95.exe</Button>
      )}

      {secondOpen ? (
        <Window className='window'>
          <WindowHeader active={false} className='window-title'>
            <span>not-active.exe</span>
            <Button
              aria-label='Close not-active.exe'
              onClick={() => setSecondOpen(false)}
            >
              <span className='close-icon' />
            </Button>
          </WindowHeader>
          <WindowContent>I am not active</WindowContent>
        </Window>
      ) : (
        <Button onClick={() => setSecondOpen(true)}>Open not-active.exe</Button>
      )}
    </>
  );
}

Default.story = {
  name: 'default'
};
