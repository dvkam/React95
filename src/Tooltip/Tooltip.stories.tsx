import type { Meta } from '@storybook/react-vite';
import { Button, Tooltip } from 'kit95';
import { useState } from 'react';

export default {
  title: 'Controls/Tooltip',
  component: Tooltip
} as Meta<typeof Tooltip>;

export function Default() {
  const [locked, setLocked] = useState(false);
  return (
    <div style={{ paddingBlock: 64, textAlign: 'center' }}>
      <Tooltip
        text={
          locked
            ? 'Allow changes to this file'
            : 'Prevent edits while you share this file'
        }
        enterDelay={300}
        leaveDelay={100}
      >
        <Button
          type='button'
          active={locked}
          aria-pressed={locked}
          onClick={() => setLocked(!locked)}
        >
          {locked ? 'Unlock' : 'Lock'}
        </Button>
      </Tooltip>
    </div>
  );
}
