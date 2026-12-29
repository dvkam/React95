import { act, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import { Tooltip as Root } from '../index';
import { TokenField } from '../TokenField/TokenField';
import { createTooltipController, getTooltipPlacement } from './core';
import { Tooltip } from './Tooltip';

describe('tooltip placement', () => {
  const size = { width: 80, height: 30 };
  const page = { width: 320, height: 480 };
  const rect = { ...size, left: 10, top: 2 };
  it('flips at the top and right edges and clamps the other axis', () => {
    expect(getTooltipPlacement(rect, size, page)).toEqual({
      x: 0,
      y: 34,
      side: 'bottom'
    });
    expect(
      getTooltipPlacement({ ...rect, left: 240 }, size, page, 'right')
    ).toEqual({ x: -84, y: 2, side: 'left' });
    expect(
      getTooltipPlacement({ ...rect, top: 450, left: 1 }, size, page, 'bottom')
    ).toEqual({ x: 3, y: -34, side: 'top' });
  });
});

describe('tooltip interactions', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
  });

  it('describes a button mounted inside a hidden panel', async () => {
    const { getByRole, getByTestId } = render(
      <section hidden data-testid='panel'>
        <Tooltip text='Print now' id='print-label'>
          <button type='button'>Print</button>
        </Tooltip>
      </section>
    );
    await Promise.resolve();
    getByTestId('panel').hidden = false;
    expect(getByRole('button')).toHaveAttribute(
      'aria-describedby',
      'print-label'
    );
    expect(getByTestId('tooltip-wrapper').tabIndex).toBe(-1);
  });

  it('lets Escape close directory suggestions before closing the tooltip', () => {
    const close = vi.fn();
    const ada = { id: 'a', name: 'Ada', email: 'ada@example.org', team: 'Art' };
    const ui = render(
      <Tooltip text='Choose a reviewer' enterDelay={0} onClose={close}>
        <TokenField
          value={[]}
          query='Ada'
          suggestions={[ada]}
          onChange={vi.fn()}
          onQueryChange={vi.fn()}
        />
      </Tooltip>
    );
    const field = ui.getByRole('combobox');
    act(() => field.focus());
    vi.runAllTimers();
    expect(field).toHaveAttribute('aria-expanded', 'true');
    const tip = ui.getByRole('tooltip');
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(field).toHaveAttribute('aria-expanded', 'false');
    expect(field).toHaveFocus();
    expect(tip).not.toHaveAttribute('hidden');
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(tip).toHaveAttribute('hidden');
    expect(close).toHaveBeenCalledOnce();
  });

  it('closes once when Escape is followed by blur', () => {
    const close = vi.fn();
    const { getByRole } = render(
      <Tooltip text='Print now' enterDelay={0} onClose={close}>
        <button type='button'>Print</button>
      </Tooltip>
    );
    const button = getByRole('button');
    fireEvent.focus(button);
    vi.runAllTimers();
    fireEvent.keyDown(button, { key: 'Escape', keyCode: 229 });
    expect(close).not.toHaveBeenCalled();
    const canceled = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true
    });
    canceled.preventDefault();
    fireEvent(button, canceled);
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(button, { key: 'Escape' });
    fireEvent.blur(button);
    vi.runAllTimers();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it.each([Tooltip, Root])(
    'describes the trigger without a second tab stop',
    Component => {
      const ref = createRef<HTMLSpanElement>();
      const open = vi.fn();
      const close = vi.fn();
      const app = (id: string) => (
        <Component
          text='Save a copy'
          id={id}
          ref={ref}
          enterDelay={20}
          leaveDelay={5}
          onOpen={open}
          onClose={close}
        >
          <button type='button' aria-describedby='existing'>
            Save
          </button>
        </Component>
      );
      const { getByRole, getByTestId, rerender, unmount } = render(
        app('save-tip')
      );
      const button = getByRole('button');
      const wrapper = getByTestId('tooltip-wrapper');
      expect(wrapper.tabIndex).toBe(-1);
      expect(button).toHaveAttribute('aria-describedby', 'existing save-tip');
      expect(ref.current).toHaveAttribute('hidden');
      fireEvent.focus(button);
      vi.advanceTimersByTime(19);
      expect(open).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(getByRole('tooltip')).toBe(ref.current);
      fireEvent.mouseEnter(wrapper);
      fireEvent.blur(button);
      vi.advanceTimersByTime(10);
      expect(close).not.toHaveBeenCalled();
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(ref.current).toHaveAttribute('hidden');
      expect(close).toHaveBeenCalledTimes(1);
      rerender(app('new-tip'));
      expect(button).toHaveAttribute('aria-describedby', 'existing new-tip');
      fireEvent.mouseEnter(wrapper);
      unmount();
      vi.runAllTimers();
      expect(open).toHaveBeenCalledTimes(1);
      expect(button).toHaveAttribute('aria-describedby', 'existing');
    }
  );

  it('connects a plain trigger, handles Escape during the delay and restores original attributes', async () => {
    const wrapper = document.createElement('div');
    const tip = document.createElement('span');
    tip.id = 'help';
    tip.hidden = true;
    tip.setAttribute('role', 'tooltip');
    wrapper.append(tip);
    const open = vi.fn();
    const binding = createTooltipController(wrapper, tip, {
      enterDelay: 15,
      onOpen: open
    });
    try {
      expect(wrapper.tabIndex).toBe(0);
      fireEvent.mouseEnter(wrapper);
      fireEvent.keyDown(document, { key: 'Escape' });
      vi.advanceTimersByTime(15);
      expect(open).not.toHaveBeenCalled();
      fireEvent.mouseLeave(wrapper);
      const button = document.createElement('button');
      wrapper.append(button);
      await Promise.resolve();
      expect(button).toHaveAttribute('aria-describedby', 'help');
      expect(wrapper.tabIndex).toBe(-1);
      fireEvent.focusIn(button);
      vi.advanceTimersByTime(15);
      expect(tip.hidden).toBe(false);
      fireEvent.focusOut(button);
      vi.runAllTimers();
      expect(tip.hidden).toBe(true);
    } finally {
      binding.destroy();
    }
    expect(wrapper.querySelector('button')).not.toHaveAttribute(
      'aria-describedby'
    );
    expect(wrapper).not.toHaveAttribute('tabindex');
  });
});

it('renders the hidden description on the server', () => {
  const html = renderToString(
    <Root text='Save'>
      <button type='button'>Copy</button>
    </Root>
  );
  expect(html).toContain('role="tooltip"');
  expect(html).toContain('hidden=""');
  expect(html).toContain('Save');
  expect(html).not.toContain('<style');
});
