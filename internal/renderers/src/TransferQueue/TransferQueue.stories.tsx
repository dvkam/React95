import type { Meta, StoryObj } from '@storybook/react-vite';
import { TransferQueue, type TransferItem } from 'kit95';
import { useState } from 'react';

import { themeFor } from '../../../../.storybook/theme-picker/constants';
import { TransferDesk } from '../../../../playground/src/components/TransferDesk';

export default {
  title: 'Controls/TransferQueue',
  component: TransferQueue
} satisfies Meta<typeof TransferQueue>;

// The playground owns the simulated transport. No bytes leave the browser.
export const RetryFailedFile: StoryObj<typeof TransferQueue> = {
  render: (_, { globals }) => (
    <div style={{ maxWidth: 760, marginInline: 'auto' }}>
      <TransferDesk theme={themeFor(globals['theme'])} />
    </div>
  )
};

export function Empty() {
  return <TransferQueue items={[]} onAction={() => {}} />;
}

export function LongNames() {
  const [items, setItems] = useState<TransferItem[]>([
    {
      id: 'one',
      attemptId: 1,
      name: 'Final-artwork-for-the-European-edition-of-the-annual-report.pdf',
      phase: 'queued'
    },
    { id: 'two', attemptId: 1, name: 'خريطة-الموقع.png', phase: 'queued' }
  ]);
  return (
    <div style={{ maxWidth: 320 }}>
      <TransferQueue
        items={items}
        onAction={id => setItems(rows => rows.filter(row => row.id !== id))}
      />
    </div>
  );
}
