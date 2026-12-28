import { fireEvent, within } from '@testing-library/react';

import { mountTreeView } from './dom';

const tree = [
  {
    id: 1,
    label: 'Files',
    items: [
      {
        id: 2,
        label: 'Archive',
        disabled: true,
        items: [{ id: 3, label: 'Old' }]
      },
      { id: '1', label: 'Recent' }
    ]
  },
  { id: 4, label: 'Pictures' }
];

it('navigates with one tab stop and keeps selection separate from arrow movement', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onNodeToggle = vi.fn();
  const onNodeSelect = vi.fn();
  const options = {
    tree,
    ariaLabel: 'Folders',
    defaultExpanded: [2],
    onNodeToggle,
    onNodeSelect
  };
  const view = mountTreeView(host, options);
  const item = (name: string) => within(host).getByRole('treeitem', { name });
  const files = item('Files');
  const key = (key: string) =>
    fireEvent.keyDown(document.activeElement ?? host, { key });
  expect(files.tabIndex).toBe(0);
  files.focus();
  key('ArrowRight');
  expect(onNodeToggle).toHaveBeenCalledWith(expect.anything(), [2, 1]);
  expect(onNodeSelect).not.toHaveBeenCalled();
  expect(item('Old')).toHaveAttribute('aria-disabled', 'true');
  key('ArrowRight');
  const recent = item('Recent');
  expect(recent).toHaveFocus();
  key(' ');
  expect(onNodeSelect).toHaveBeenCalledWith(expect.anything(), '1');
  view.update({ ...options, tree: tree.toReversed() });
  expect(recent).toHaveFocus();
  expect(recent).toHaveAttribute('aria-selected', 'true');
  key('p');
  expect(item('Pictures')).toHaveFocus();
  expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  key('End');
  expect(recent).toHaveFocus();
  view.update({ ...options, expanded: [] });
  expect(files).toHaveFocus();
  expect(recent).not.toBeInTheDocument();
  view.destroy();
  key('Home');
  expect(host).toBeEmptyDOMElement();
  host.remove();
});

it('reports controlled changes and honors disabled branches and cancelled navigation', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onNodeToggle = vi.fn();
  const onNodeSelect = vi.fn();
  const options = {
    tree,
    ariaLabel: 'Folders',
    expanded: [],
    selected: 4,
    onNodeToggle,
    onNodeSelect
  };
  const view = mountTreeView(host, options);
  const ui = within(host);
  const files = ui.getByRole('treeitem', { name: 'Files' });
  const title = ui.getByText('Files');
  title.click();
  expect(files).toHaveFocus();
  expect(files).toHaveAttribute('aria-expanded', 'false');
  expect(files).toHaveAttribute('aria-selected', 'false');
  expect(onNodeSelect).toHaveBeenCalledWith(expect.anything(), 1);
  expect(onNodeToggle).toHaveBeenCalledWith(expect.anything(), [1]);
  view.update({ ...options, onKeyDown: event => event.preventDefault() });
  fireEvent.keyDown(files, { key: 'End' });
  expect(files).toHaveFocus();
  view.update({ ...options, disabled: true });
  expect(host.querySelector('[tabindex="0"]')).toBeNull();
  title.click();
  view.update(options);
  view.destroy();
  title.click();
  fireEvent.keyDown(files, { key: 'Enter' });
  expect(onNodeSelect).toHaveBeenCalledTimes(1);
  expect(onNodeToggle).toHaveBeenCalledTimes(1);
  host.remove();
});
