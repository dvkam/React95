import { within } from '@testing-library/react';
import { createApp, h } from 'vue';

import { TreeView, type TreeViewOptions } from './vue';

it('accepts typed tree callbacks in Vue render functions', () => {
  const host = document.createElement('div');
  const id = { path: '/draft' };
  const select = vi.fn<(path: string) => void>();
  const options: TreeViewOptions<typeof id> = {
    tree: [{ id, label: 'Draft' }],
    onNodeSelect: (_, folder) => select(folder.path)
  };
  const app = createApp(() => h(TreeView, { options }));
  app.mount(host);
  within(host).getByText('Draft').click();
  expect(select).toHaveBeenCalledWith('/draft');
  app.unmount();
});
