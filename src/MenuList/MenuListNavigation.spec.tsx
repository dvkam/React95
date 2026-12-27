import { fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import * as root from '../index';
import * as standalone from './MenuList';

describe.each([
  ['root', root],
  ['standalone', standalone]
] as const)('%s menu', (_, { MenuList, MenuListItem }) => {
  it('forwards refs, moves focus and activates buttons without submitting', () => {
    const open = vi.fn();
    const form = vi.fn();
    const list = createRef<HTMLUListElement>();
    const item = createRef<HTMLLIElement>();
    const { getByRole } = render(
      <form onSubmit={form}>
        <MenuList ref={list} aria-label='File' className='custom'>
          <MenuListItem ref={item}>Save</MenuListItem>
          <MenuListItem as='a' href='#disabled' disabled>
            Close
          </MenuListItem>
          <MenuListItem as='button' onClick={open}>
            Open
          </MenuListItem>
        </MenuList>
      </form>
    );
    const first = getByRole('menuitem', { name: 'Save' });
    const last = getByRole('menuitem', { name: 'Open' });
    const blocked = getByRole('menuitem', { name: 'Close' });
    expect(getByRole('menu', { name: 'File' })).toBe(list.current);
    expect(list.current).toHaveClass('custom', 'kit95-menu-list');
    expect(item.current).toBe(first);
    expect(first.tabIndex).toBe(0);
    expect(fireEvent.click(blocked)).toBe(false);
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(last).toHaveFocus();
    expect(first.tabIndex).toBe(-1);
    expect(last.tabIndex).toBe(0);
    fireEvent.keyDown(last, { key: ' ' });
    fireEvent.keyDown(last, { key: 'Enter', repeat: true });
    fireEvent.keyDown(last, { key: 'Enter' });
    expect(open).toHaveBeenCalledTimes(2);
    expect(form).not.toHaveBeenCalled();
  });

  it('leaves managed tab stops and canceled key events alone', () => {
    const keyDown = vi.fn((e: React.KeyboardEvent) => e.preventDefault());
    const tree = (manageFocus: boolean) => (
      <MenuList manageFocus={manageFocus} inline onKeyDown={keyDown}>
        <MenuListItem tabIndex={-1}>A</MenuListItem>
        <MenuListItem tabIndex={0}>B</MenuListItem>
      </MenuList>
    );
    const { getByRole, rerender } = render(tree(false));
    const first = getByRole('menuitem', { name: 'A' });
    const second = getByRole('menuitem', { name: 'B' });
    first.focus();
    expect(second.tabIndex).toBe(0);
    rerender(tree(true));
    expect(getByRole('menu')).toHaveAttribute('aria-orientation', 'horizontal');
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(keyDown).toHaveBeenCalledTimes(1);
    expect(first).toHaveFocus();
    rerender(tree(false));
    expect(first.tabIndex).toBe(-1);
    expect(second.tabIndex).toBe(0);
  });
});

it('renders disabled menu items on the server', () => {
  const html = renderToString(
    <root.MenuList shadow>
      <root.MenuListItem>Open</root.MenuListItem>
      <root.MenuListItem size='sm' disabled>
        Save
      </root.MenuListItem>
    </root.MenuList>
  );
  expect(html).toContain('aria-disabled="true"');
  expect(html).not.toContain(' size=');
  expect(html).not.toContain('<style');
});
