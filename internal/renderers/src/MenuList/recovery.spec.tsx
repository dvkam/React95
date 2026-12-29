import { fireEvent, render, within } from '@testing-library/react';

import { mountMenuList } from './dom';
import { MenuList, MenuListItem } from './MenuList';

const rows = ['Build', 'Copy', 'Save'].map(label => ({ id: label, label }));

function setup(renderer: 'React' | 'DOM') {
  const box = document.body.appendChild(document.createElement('main'));
  const external = box.appendChild(document.createElement('button'));
  const host = box.appendChild(document.createElement('div'));
  const select = vi.fn();
  const react =
    renderer === 'React'
      ? render(<MenuList />, { container: host })
      : undefined;
  const control = react ? undefined : mountMenuList(host);
  onTestFinished(() => {
    control?.destroy();
    box.remove();
  });
  const update = async (
    items: { id: string; label: string; disabled?: boolean }[]
  ) => {
    if (react)
      react.rerender(
        <MenuList>
          {items.map(item => (
            <MenuListItem
              key={item.id}
              disabled={Boolean(item.disabled)}
              onClick={select}
            >
              {item.label}
            </MenuListItem>
          ))}
        </MenuList>
      );
    else control?.update({ items, onSelect: select });
    await Promise.resolve();
  };
  const ui = within(host);
  return {
    update,
    external,
    select,
    root: ui.getByRole('menu'),
    item: (name: string) => ui.getByRole('menuitem', { name })
  };
}

describe.each(['React', 'DOM'] as const)('%s MenuList', renderer => {
  it('keeps focus in the menu while it is empty and starts a fresh search on refill', async () => {
    const { update, root, item, select } = setup(renderer);
    await update(rows);
    item('Build').focus();
    fireEvent.keyDown(item('Build'), { key: 'c' });
    expect(item('Copy')).toHaveFocus();
    await update([]);
    expect(root).toHaveFocus();
    expect(root.tabIndex).toBe(-1);
    await update(rows.map(row => ({ ...row, disabled: true })));
    expect(root).toHaveFocus();
    await update(rows);
    expect(item('Build')).toHaveFocus();
    expect(root).not.toHaveAttribute('tabindex');
    fireEvent.keyDown(item('Build'), { key: 's' });
    expect(item('Save')).toHaveFocus();
    expect(select).not.toHaveBeenCalled();
  });

  it('leaves focus with the user after a move outside the empty menu', async () => {
    const { update, root, item, external } = setup(renderer);
    external.focus();
    await update(rows);
    expect(external).toHaveFocus();
    item('Save').focus();
    await update(rows.map(row => ({ ...row, disabled: true })));
    expect(root).toHaveFocus();
    external.focus();
    await update(rows);
    expect(external).toHaveFocus();
    expect(item('Build').tabIndex).toBe(0);
    expect(root).not.toHaveAttribute('tabindex');
  });

  it('respects an explicit blur even when the menu refills in the same task', async () => {
    const { update, root, item } = setup(renderer);
    await update(rows);
    item('Build').focus();
    await update([]);
    expect(root).toHaveFocus();
    root.blur();
    await update(rows);
    expect(document.body).toHaveFocus();
  });

  it('moves focus if an item becomes disabled without closing the menu', async () => {
    const { update, item } = setup(renderer);
    await update(rows);
    item('Build').focus();
    await update(
      rows.map(row => ({ ...row, disabled: row.label === 'Build' }))
    );
    expect(item('Copy')).toHaveFocus();
    await update(rows.slice(2));
    expect(item('Save')).toHaveFocus();
  });

  it('lets the input method handle navigation, typing and activation', async () => {
    const { update, item, select } = setup(renderer);
    await update(rows);
    const build = item('Build');
    build.focus();
    for (const flags of [{ isComposing: true }, { keyCode: 229 }]) {
      for (const key of ['ArrowDown', 'c', 'Enter', ' '])
        expect(fireEvent.keyDown(build, { key, ...flags })).toBe(true);
    }
    expect(build).toHaveFocus();
    expect(select).not.toHaveBeenCalled();
  });
});
