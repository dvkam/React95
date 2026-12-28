import { fireEvent, within } from '@testing-library/react';

import { mountMenuList, mountMenuListItem } from './dom';

function setup() {
  const form = document.createElement('form');
  document.body.append(form);
  onTestFinished(() => form.remove());
  return { form, ui: within(form) };
}

it('routes custom menu content, styling and refs to their keyed items', () => {
  const { form, ui } = setup();
  const ref = { current: null as HTMLElement | null };
  const item = { current: null as HTMLElement | null };
  const label = document.createElement('span');
  label.textContent = 'Print';
  const open = { id: 'open', label: 'Open' };
  const print = {
    id: 'print',
    label,
    ref: item,
    as: 'button' as const,
    size: 'sm' as const,
    primary: true,
    className: 'print'
  };
  const onSelect = vi.fn();
  const options = {
    ref,
    items: [open, print],
    style: { width: 160 },
    onSelect,
    ariaLabel: 'File'
  };
  const menu = mountMenuList(form, options);
  const list = ui.getByRole('menu');
  const button = ui.getByRole('menuitem', { name: 'Print' });
  expect(ref.current).toBe(list);
  expect(item.current).toBe(button);
  expect(list).toHaveStyle({ width: '160px' });
  expect(button).toHaveClass('kit95-menu-item', 'print');
  expect(button).toHaveAttribute('type', 'button');
  expect(button).toHaveAttribute('data-size', 'sm');
  expect(button).toHaveAttribute('data-primary');
  label.click();
  expect(onSelect).toHaveBeenCalledWith('print', expect.any(MouseEvent));
  button.focus();
  menu.update({
    ...options,
    as: 'nav',
    items: [open, { ...print, as: 'a', href: '#print' }]
  });
  expect(item.current).toHaveFocus();
  expect(item.current).toHaveAttribute('href', '#print');
  expect(item.current).toContainElement(label);
  expect(ref.current?.localName).toBe('nav');
  button.click();
  expect(onSelect).toHaveBeenCalledOnce();
  menu.update({ ...options, items: [open] });
  expect(item.current).toBeNull();
  expect(ui.getByRole('menuitem')).toHaveFocus();
  menu.destroy();
  expect(ref.current).toBeNull();
});

it('supports caller-managed focus, checked roles, canceled shortcuts and disabled links', () => {
  const { form, ui } = setup();
  const onSelect = vi.fn();
  const onKeyDown = vi.fn((event: KeyboardEvent) => event.preventDefault());
  const first = {
    id: 'one',
    label: 'One',
    tabIndex: -1,
    role: 'menuitemcheckbox',
    'aria-checked': true
  };
  const second = { id: 'two', label: 'Two', tabIndex: 0 };
  const third = {
    id: 'three',
    label: 'Three',
    as: 'a' as const,
    href: '#three',
    'aria-disabled': true
  };
  const options = { items: [first, second, third], inline: true, onSelect };
  const menu = mountMenuList(form, { ...options, manageFocus: false });
  expect(ui.getByRole('menu')).toHaveAttribute(
    'aria-orientation',
    'horizontal'
  );
  const one = ui.getByRole('menuitemcheckbox', { checked: true });
  const two = ui.getByRole('menuitem', { name: 'Two' });
  const three = ui.getByRole('menuitem', { name: 'Three' });
  expect(three).not.toHaveAttribute('href');
  expect(fireEvent.click(three)).toBe(false);
  expect(onSelect).not.toHaveBeenCalled();
  one.focus();
  fireEvent.keyDown(one, { key: 'ArrowRight' });
  expect(one).toHaveFocus();
  expect(two.tabIndex).toBe(0);
  menu.update({ ...options, onKeyDown });
  fireEvent.keyDown(one, { key: 'ArrowRight' });
  expect(onKeyDown).toHaveBeenCalledOnce();
  expect(one).toHaveFocus();
  menu.update(options);
  fireEvent.keyDown(one, { key: 'ArrowRight' });
  expect(two).toHaveFocus();
  fireEvent.keyDown(two, { key: 'ArrowRight' });
  expect(one).toHaveFocus();
  menu.update({ ...options, manageFocus: false });
  expect(one.tabIndex).toBe(-1);
  expect(two.tabIndex).toBe(0);
  menu.destroy();
});

it('can render a standalone item and releases handlers when its tag changes', () => {
  const { form, ui } = setup();
  const onClick = vi.fn();
  const item = mountMenuListItem(form, {
    children: 'Save',
    as: 'button',
    onClick
  });
  const button = ui.getByRole('menuitem');
  expect(button).toHaveAttribute('type', 'button');
  button.click();
  item.update({
    children: 'Draft',
    as: 'a',
    href: '#draft',
    disabled: true,
    onClick
  });
  const link = ui.getByRole('menuitem');
  button.click();
  expect(fireEvent.click(link)).toBe(false);
  expect(onClick).toHaveBeenCalledOnce();
  item.destroy();
  expect(form).toBeEmptyDOMElement();
});

it('honors an explicit menu role and orientation and rejects duplicate items before replacing a menu', () => {
  const { form, ui } = setup();
  const items = [
    { id: 'a', label: 'One' },
    { id: 'b', label: 'Two' }
  ];
  const options = { items, role: 'menubar' };
  const menu = mountMenuList(form, options);
  const bar = ui.getByRole('menubar');
  menu.focusFirst();
  const first = ui.getByRole('menuitem', { name: 'One' });
  const last = ui.getByRole('menuitem', { name: 'Two' });
  expect(() =>
    menu.update({ ...options, as: 'nav', items: [...items, ...items] })
  ).toThrow('unique item IDs');
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(last).toHaveFocus();
  menu.update({ ...options, inline: true, 'aria-orientation': 'vertical' });
  expect(bar).toHaveAttribute('aria-orientation', 'vertical');
  fireEvent.keyDown(last, { key: 'ArrowUp' });
  expect(first).toHaveFocus();
  menu.destroy();
});

it('releases displaced refs before assigning them to surviving items', () => {
  const { form, ui } = setup();
  const ref = { current: null as HTMLElement | null };
  const open = { id: 'open', label: 'Open' };
  const save = { id: 'save', label: 'Save' };
  const menu = mountMenuList(form, { items: [{ ...open, ref }, save] });
  const button = ui.getByRole('menuitem', { name: 'Save' });
  button.focus();
  menu.update({ items: [{ ...save, ref }, open] });
  expect(ref.current).toBe(button);
  expect(button).toHaveFocus();
  menu.destroy();
  expect(ref.current).toBeNull();
});
