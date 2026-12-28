import { hydrateControl } from '../hydrate';
import { renderControl } from '../server';
import { mountTreeView } from './dom';

const options = {
  ariaLabel: 'Folders',
  tree: [
    {
      id: 1,
      label: 'Files',
      items: [
        {
          id: 'files',
          label: 'Print',
          items: [{ id: 'notes', label: 'Notes' }]
        }
      ]
    },
    { id: '1', label: 'Music', items: [{ id: 'cd', label: 'CD' }] }
  ],
  defaultExpanded: ['1']
};

function setup() {
  const host = document.body.appendChild(document.createElement('div'));
  host.innerHTML = renderControl(document, mountTreeView, options);
  onTestFinished(() => host.remove());
  return host;
}

it('opens collapsed branches without a script and preserves the choice on attachment', () => {
  const host = setup();
  const [files, print, music] = host.querySelectorAll('summary');
  if (!files || !print || !music) throw new Error('Missing folders.');
  expect(host.querySelector('[aria-expanded]')).toBeNull();
  expect(host.querySelectorAll('details[open]')).toHaveLength(1);
  expect(host).toHaveTextContent('Notes');
  music.click();
  files.click();
  print.click();
  print.focus();
  expect(host.querySelectorAll('details[open]')).toHaveLength(2);
  const onNodeToggle = vi.fn();
  const control = hydrateControl(host, mountTreeView, {
    ...options,
    onNodeToggle
  });
  const rows = host.querySelectorAll('[role=treeitem]');
  expect(rows).toHaveLength(4);
  expect(rows[1]).toHaveFocus();
  expect(rows[1]).toHaveAttribute('aria-expanded', 'true');
  expect(rows[3]).toHaveAttribute('aria-expanded', 'false');
  expect(onNodeToggle).not.toHaveBeenCalled();
  control.update({ ...options, onNodeToggle });
  host.querySelectorAll('summary')[1]?.click();
  expect(onNodeToggle).toHaveBeenCalledWith(expect.anything(), [1]);
  control.destroy();
  expect(host.querySelector('summary')).toBe(files);
});

it('honors controlled expansion on attachment', () => {
  const host = setup();
  host.querySelector('summary')?.click();
  const control = hydrateControl(host, mountTreeView, {
    ...options,
    expanded: []
  });
  expect(host.querySelector('details[open]')).toBeNull();
  control.destroy();
});

it('does not focus another folder after a reorder', () => {
  const host = setup();
  host.querySelector('summary')?.focus();
  const control = hydrateControl(host, mountTreeView, {
    ...options,
    tree: options.tree.toReversed()
  });
  expect(host.querySelector('[role=treeitem]')).not.toHaveFocus();
  control.destroy();
});
