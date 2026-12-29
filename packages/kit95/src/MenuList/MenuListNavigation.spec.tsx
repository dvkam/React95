import { act, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import * as root from '../index';
import * as standalone from './MenuList';

describe.each([
  ['root', root],
  ['standalone', standalone]
] as const)('%s menu', (_, { MenuList, MenuListItem }) => {
  it.each([
    { disabled: true },
    { 'aria-disabled': true },
    { 'aria-disabled': 'true' as const }
  ])(
    'omits a blocked native link before activation and restores its destination when enabled (%j)',
    async blocked => {
      const host = document.body.appendChild(document.createElement('main'));
      const click = vi.fn((event: React.MouseEvent) => event.preventDefault());
      const link = (enabled: boolean, href: string) => (
        <MenuListItem
          as='a'
          href={href}
          tabIndex={0}
          {...(enabled ? { 'aria-disabled': false } : blocked)}
          onClick={click}
        >
          Details
        </MenuListItem>
      );
      host.innerHTML = renderToString(link(false, '#first'));
      const anchor = host.querySelector('a');
      if (!anchor) throw new Error('Missing native menu anchor');
      expect(anchor).not.toHaveAttribute('href');
      expect(anchor).toHaveAttribute('aria-disabled', 'true');
      expect(anchor.tabIndex).toBe(-1);
      anchor.click();
      expect(click).not.toHaveBeenCalled();
      const app = await act(() => hydrateRoot(host, link(false, '#first')));
      onTestFinished(() => {
        act(() => app.unmount());
        host.remove();
      });
      expect(fireEvent.click(anchor)).toBe(false);
      expect(click).not.toHaveBeenCalled();
      act(() => app.render(link(true, '#current')));
      expect(host.querySelector('a')).toBe(anchor);
      expect(anchor).toHaveAttribute('href', '#current');
      expect(anchor.tabIndex).toBe(0);
      fireEvent.click(anchor);
      expect(click).toHaveBeenCalledOnce();
      act(() => app.render(link(false, '#next')));
      expect(anchor).not.toHaveAttribute('href');
    }
  );

  it('lets custom components interpret href even while disabled', () => {
    function Route({ href }: { href: string }) {
      return <span data-route={href} />;
    }
    const { container } = render(
      <MenuListItem as={Route} href='/details' disabled />
    );
    expect(container.firstElementChild).toHaveAttribute(
      'data-route',
      '/details'
    );
  });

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
