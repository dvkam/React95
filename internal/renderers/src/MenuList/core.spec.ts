import { fireEvent } from '@testing-library/react';

import { createMenuController } from './core';

function requireElement<T extends Element>(element: T | null | undefined) {
  if (!element) throw new Error('Missing menu element');
  return element;
}

const setup = () => {
  const box = document.createElement('div');
  box.innerHTML = `
    <ul role="menu" aria-label="File">
      <li role="menuitem" tabindex="1">Browse</li>
      <li role="menuitem" aria-disabled="true">Blocked</li>
      <li role="menuitem" hidden>Invisible</li>
      <li role="separator"></li>
      <li role="menuitemcheckbox" aria-checked="true">Paste</li>
      <li role="menuitemradio" aria-checked="false" aria-label="Properties">Item</li>
      <li role="menuitem">Print
        <ul role="menu"><li tabindex="0" role="menuitem">Nested</li></ul>
      </li>
    </ul>`;
  document.body.append(box);
  const list = requireElement(box.querySelector('ul'));
  const controller = createMenuController(list);
  const items = Array.from(list.children) as HTMLElement[];
  const press = (key: string) =>
    fireEvent.keyDown(requireElement(document.activeElement), { key });
  return { box, list, items, press, controller };
};
afterEach(() => document.body.replaceChildren());

it('wraps in both directions, skips hidden and disabled entries and leaves Tab alone', () => {
  const { items, controller, press } = setup();
  expect(items.map(i => i.tabIndex)).toEqual([0, -1, -1, -1, -1, -1, -1]);
  controller.focusFirst();
  press('ArrowUp');
  expect(items[6]).toHaveFocus();
  press('ArrowDown');
  expect(items[0]).toHaveFocus();
  press('ArrowDown');
  expect(items[4]).toHaveFocus();
  press('End');
  expect(items[6]).toHaveFocus();
  press('Home');
  expect(items[0]).toHaveFocus();
  expect(press('Tab')).toBe(true);
  expect(press('Escape')).toBe(true);
  controller.destroy();
});

it('matches accessible labels, cycles initials and ignores shortcuts and composition', () => {
  const { items, controller, press } = setup();
  controller.focusFirst();
  press('p');
  expect(items[4]).toHaveFocus();
  press('p');
  expect(items[5]).toHaveFocus();
  press('r');
  press('i');
  expect(items[6]).toHaveFocus();
  for (const key of ['ctrlKey', 'metaKey', 'altKey', 'isComposing']) {
    expect(
      fireEvent.keyDown(requireElement(items[6]), { key: 'Home', [key]: true })
    ).toBe(true);
  }
  expect(items[6]).toHaveFocus();
  controller.destroy();
});

it('respects direction and orientation and handles a key before mutation delivery', () => {
  const { list, items, controller, press } = setup();
  list.style.direction = 'rtl';
  list.setAttribute('aria-orientation', 'horizontal');
  controller.focusFirst();
  press('ArrowRight');
  expect(items[6]).toHaveFocus();
  expect(press('ArrowDown')).toBe(true);
  requireElement(items[0]).hidden = true;
  press('ArrowLeft');
  expect(items[4]).toHaveFocus();
  controller.destroy();
});

it('refreshes changed items and restores tab stops on removal and cleanup', async () => {
  const { controller, list, items } = setup();
  const first = requireElement(items[0]);
  first.remove();
  await Promise.resolve();
  expect(first.tabIndex).toBe(1);
  expect(items[4]?.tabIndex).toBe(0);
  list.prepend(first);
  requireElement(items[4]).setAttribute('aria-disabled', 'true');
  await Promise.resolve();
  expect(first.tabIndex).toBe(0);
  controller.destroy();
  controller.destroy();
  expect(first.tabIndex).toBe(1);
  expect(items[4]).not.toHaveAttribute('tabindex');
  first.focus();
  expect(fireEvent.keyDown(first, { key: 'End' })).toBe(true);
  expect(first).toHaveFocus();
});

it('does not take focus from nested menus or suppress their events', () => {
  const { controller, list } = setup();
  const nested = requireElement(
    list.querySelector<HTMLElement>(':scope ul li')
  );
  nested.focus();
  expect(fireEvent.keyDown(nested, { key: 'Home' })).toBe(true);
  expect(nested).toHaveFocus();
  expect(nested.tabIndex).toBe(0);
  controller.destroy();
});

it('sets one tab stop when a menu mounts inside a hidden panel', () => {
  const { box, list, items, controller } = setup();
  controller.destroy();
  box.hidden = true;
  const next = createMenuController(list);
  box.hidden = false;
  expect(items[0]?.tabIndex).toBe(0);
  next.destroy();
});

it('prevents a disabled link from navigating even on a programmatic click', () => {
  const { controller, list } = setup();
  const link = document.createElement('a');
  link.href = '#no';
  link.setAttribute('role', 'menuitem');
  link.setAttribute('aria-disabled', 'true');
  list.append(link);
  const click = vi.fn();
  link.addEventListener('click', click);
  expect(fireEvent.click(link)).toBe(false);
  expect(click).not.toHaveBeenCalled();
  controller.destroy();
});

it('preserves the host tab index and never moves focus after teardown', async () => {
  const { list, controller } = setup();
  list.tabIndex = 0;
  controller.focusFirst();
  const children = Array.from(list.childNodes);
  list.replaceChildren();
  await Promise.resolve();
  expect(list).toHaveFocus();
  expect(list.tabIndex).toBe(0);
  controller.destroy();
  list.append(...children);
  await Promise.resolve();
  expect(list).toHaveFocus();
  expect(list.tabIndex).toBe(0);
});

it.each([true, false])(
  'keeps focus outside a shadow menu after removal, empty=%s',
  async empty => {
    const { list, controller } = setup();
    const host = document.body.appendChild(document.createElement('div'));
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(list);
    const outside = document.body.appendChild(document.createElement('button'));
    controller.focusFirst();
    expect(shadow.activeElement).toBe(list.firstElementChild);
    if (empty) list.replaceChildren();
    else list.firstElementChild?.remove();
    outside.focus();
    await Promise.resolve();
    await Promise.resolve();
    expect(outside).toHaveFocus();
    controller.destroy();
  }
);
