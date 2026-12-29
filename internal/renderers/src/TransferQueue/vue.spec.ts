import { fireEvent, within } from '@testing-library/react';
import { createApp, h, nextTick, shallowRef } from 'vue';

import { FileDropField, type FilePickResult } from '../FileDropField/vue';
import { TransferQueue, type TransferItem } from './vue';

it('connects the Vue picker and queue without querying the host for the input', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const items = shallowRef<TransferItem[]>([]);
  const picker: { current: HTMLInputElement | null } = { current: null };
  function onPick({ accepted }: FilePickResult) {
    items.value = accepted.map(file => ({
      id: file.name,
      name: file.name,
      phase: 'queued',
      attemptId: 1
    }));
  }
  const app = createApp(() => [
    h(FileDropField, { options: { ref: picker, onPick } }),
    h(TransferQueue, {
      options: {
        items: items.value,
        browseFocusRef: picker,
        onAction: () => {
          items.value = [];
        }
      }
    })
  ]);
  app.mount(host);
  const ui = within(host);
  const input = ui.getByLabelText(/Files to upload.*Browse files/);
  expect(picker.current).toBe(input);
  fireEvent.change(input, { target: { files: [new File([''], 'a.pdf')] } });
  await nextTick();
  const remove = ui.getByRole('button', { name: 'Remove a.pdf' });
  remove.focus();
  remove.click();
  await nextTick();
  expect(input).toHaveFocus();
  app.unmount();
  expect(picker.current).toBeNull();
  host.remove();
});
