import { fireEvent, within } from '@testing-library/react';
import { createRoot, createSignal, flush } from 'solid-js';

import { createTreeView, type TreeViewItem } from './solid';

it('keeps object IDs and SVG icons in a controlled Solid tree', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const parent = { path: '/docs' };
  const child = { path: '/docs/notes' };
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const tree: TreeViewItem<typeof parent>[] = [
    {
      id: parent,
      label: 'Docs',
      icon,
      items: [{ id: child, label: 'Notes' }]
    }
  ];
  const selected = vi.fn<(id: typeof parent) => void>();
  const ref = { current: null };
  const dispose = createRoot(cleanup => {
    const [expanded, setExpanded] = createSignal<(typeof parent)[]>([]);
    createTreeView<typeof parent>(() => ({
      ref,
      tree,
      ariaLabel: 'Files',
      expanded: expanded(),
      onNodeToggle: (_, next) => setExpanded(next),
      onNodeSelect: (_, id) => selected(id)
    }))(host);
    return cleanup;
  });
  flush();
  const ui = within(host);
  const folder = ui.getByRole('treeitem', { name: 'Docs' });
  expect(ref.current).toBe(ui.getByRole('tree'));
  folder.focus();
  fireEvent.keyDown(folder, { key: 'ArrowRight' });
  flush();
  expect(folder).toHaveAttribute('aria-expanded', 'true');
  expect(folder.querySelector('svg')).toBe(icon);
  expect(selected).not.toHaveBeenCalled();
  ui.getByText('Notes').click();
  expect(selected.mock.calls[0]?.[0]).toBe(child);
  dispose();
  expect(ref.current).toBeNull();
  expect(host).toBeEmptyDOMElement();
  host.remove();
});
