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

it('keeps the tree role in place while a focused branch changes state', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const options = { tree, ariaLabel: 'Project', defaultExpanded: [1] };
  Object.defineProperty(options, 'title', { value: 'Browse files' });
  const view = mountTreeView(host, options);
  const root = within(host).getByRole('tree');
  expect(root).toHaveAttribute('title', 'Browse files');
  const files = within(root).getByRole('treeitem', { name: 'Files' });
  files.focus();
  const observer = new MutationObserver(() => {});
  observer.observe(root, { attributeFilter: ['role'] });

  fireEvent.keyDown(files, { key: 'ArrowLeft' });
  expect(files).toHaveAttribute('aria-expanded', 'false');
  fireEvent.keyDown(files, { key: 'ArrowRight' });
  expect(files).toHaveAttribute('aria-expanded', 'true');
  view.update({ ...options, role: 'list' });
  expect(root).toHaveRole('tree');
  expect(files).toHaveFocus();
  const changes = observer.takeRecords();
  observer.disconnect();
  view.destroy();
  host.remove();
  expect(changes).toHaveLength(0);
});

it('names each branch after its disclosure and skips icon text during typeahead', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const items = [
    { id: 1, label: 'Archive' },
    {
      id: 2,
      label: 'Files',
      icon: 'Folder icon',
      items: [{ id: 3, label: 'Letter.txt' }]
    }
  ];
  const options = { tree: items, ariaLabel: 'Project', defaultExpanded: [2] };
  const view = mountTreeView(host, options);
  const ui = within(host);
  const files = ui.getByRole('treeitem', { name: 'Files' });
  expect(files.querySelector('details')).toHaveAccessibleName('Files');
  expect(ui.getByRole('treeitem', { name: 'Letter.txt' })).toBeInTheDocument();
  ui.getByRole('treeitem', { name: 'Archive' }).focus();
  for (const key of ['f', 'i'])
    fireEvent.keyDown(document.activeElement ?? host, { key });
  expect(files).toHaveFocus();
  view.update({
    ...options,
    tree: items.map(item =>
      item.id === 2 ? { ...item, label: 'Inbox' } : item
    )
  });
  expect(files).toHaveAccessibleName('Inbox');
  fireEvent.keyDown(files, { key: 'ArrowLeft' });
  expect(files).toHaveAccessibleName('Inbox');
  expect(files).toHaveAttribute('aria-expanded', 'false');
  view.destroy();
  host.remove();
});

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
  expect(fireEvent.keyDown(files, { key: 'ArrowRight', keyCode: 229 })).toBe(
    true
  );
  expect(onNodeToggle).not.toHaveBeenCalled();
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

it('accepts mixed ID types and updates root attributes without replacing the focused item', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const ref = vi.fn();
  const onClick = vi.fn();
  const view = mountTreeView(host, {
    id: 'destinations',
    'aria-label': 'Destinations',
    'data-kit95-theme': 'matrix',
    style: { maxWidth: '240px' },
    ref,
    onClick,
    tree: [
      { id: 1, label: 'One' },
      { id: '1', label: 'Two' }
    ]
  });
  const ui = within(host);
  const root = ui.getByRole('tree', { name: 'Destinations' });
  expect(ref).toHaveBeenCalledWith(root);
  expect(root).toHaveAttribute('id', 'destinations');
  expect(root).toHaveAttribute('data-kit95-theme', 'matrix');
  expect(root).toHaveStyle({ 'max-width': '240px' });
  const one = ui.getByRole('treeitem', { name: 'One' });
  ui.getByText('One').click();
  expect(onClick).toHaveBeenCalledOnce();
  view.update({ tree: [{ id: 1, label: 'One' }], ariaLabel: 'Folder' });
  expect(one).toHaveFocus();
  expect(root).not.toHaveAttribute('id');
  expect(root).not.toHaveAttribute('data-kit95-theme');
  expect(root).not.toHaveStyle({ 'max-width': '240px' });
  expect(ref).toHaveBeenLastCalledWith(null);
  ui.getByText('One').click();
  expect(onClick).toHaveBeenCalledOnce();
  view.destroy();
  host.remove();
});

it('stops activation when a focus handler closes the tree', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onNodeSelect = vi.fn();
  const onNodeToggle = vi.fn();
  const view = mountTreeView(host, {
    tree: [{ id: 1, label: 'Files', items: [{ id: 2, label: 'Draft' }] }],
    onFocus: () => view.destroy(),
    onNodeSelect,
    onNodeToggle
  });
  within(host).getByText('Files').click();
  expect(onNodeSelect).not.toHaveBeenCalled();
  expect(onNodeToggle).not.toHaveBeenCalled();
  expect(host).toBeEmptyDOMElement();
  host.remove();
});

it('retains the focused item when it moves between a top-level row and a group', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const child = { id: 2, label: 'Child' };
  const moved = { id: 3, label: 'Moved' };
  const last = { id: 4, label: 'Last' };
  const parent = { id: 1, label: 'Files', items: [child] };
  const data = { tree: [parent, moved, last], expanded: [1] };
  const view = mountTreeView(host, data);
  const node = within(host).getByRole('treeitem', { name: 'Moved' });
  node.focus();
  view.update({ ...data, tree: [{ ...parent, items: [child, moved] }, last] });
  expect(node).toHaveFocus();
  expect(node.parentElement).toHaveAttribute('role', 'group');
  view.update(data);
  expect(node).toHaveFocus();
  expect(node.parentElement).toHaveAttribute('role', 'tree');
  expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  view.destroy();
  host.remove();
});

it('renames one node in place without rewriting the other rows', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const first = { id: 1, label: 'A' };
  const second = { id: 2, label: 'B' };
  const data = { tree: [first, second] };
  const view = mountTreeView(host, data);
  const unchanged = within(host).getByRole('treeitem', { name: 'A' });
  const renamed = within(host).getByRole('treeitem', { name: 'B' });
  renamed.focus();
  const observer = new MutationObserver(() => {});
  observer.observe(unchanged, {
    attributes: true,
    childList: true,
    subtree: true,
    characterData: true
  });
  second.label = 'New';
  view.update(data);
  expect(observer.takeRecords()).toHaveLength(0);
  expect(renamed).toHaveTextContent('New');
  expect(renamed).toHaveAccessibleName('New');
  expect(renamed).toHaveFocus();
  observer.disconnect();
  view.destroy();
  host.remove();
});

it('respects disabled fieldsets on mount and after focus moves to a leaf', () => {
  const host = document.createElement('fieldset');
  document.body.append(host);
  const data = { tree: [{ id: 1, label: 'Draft' }] };
  host.disabled = true;
  const view = mountTreeView(host, data);
  const item = within(host).getByRole('treeitem');
  expect(item.tabIndex).toBe(-1);
  host.disabled = false;
  view.update(data);
  expect(item.tabIndex).toBe(0);
  item.focus();
  host.disabled = true;
  view.update(data);
  expect(item.tabIndex).toBe(-1);
  expect(item).not.toHaveFocus();
  view.destroy();
  host.remove();
});
