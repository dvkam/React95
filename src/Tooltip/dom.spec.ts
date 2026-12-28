import { fireEvent } from '@testing-library/react';

import { mountTooltip } from './dom';

it('forwards trigger callbacks once at the boundary and keeps open placement after a style change', () => {
  vi.useFakeTimers();
  const host = document.createElement('div');
  document.body.append(host);
  const trigger = document.createElement('div');
  const first = document.createElement('button');
  const second = document.createElement('button');
  trigger.append(first, second);
  const ref = { current: null as HTMLElement | null };
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  const onMouseEnter = vi.fn();
  const onMouseLeave = vi.fn();
  const options = {
    trigger,
    text: 'Help',
    enterDelay: 0,
    ref,
    onFocus,
    onBlur,
    onMouseEnter,
    onMouseLeave
  };
  const tooltip = mountTooltip(host, options);
  onTestFinished(() => {
    tooltip.destroy();
    host.remove();
    vi.useRealTimers();
  });
  const wrapper = host.firstElementChild;
  if (!wrapper) throw new Error('Missing tooltip wrapper');
  first.focus();
  second.focus();
  vi.runAllTimers();
  expect(onFocus).toHaveBeenCalledOnce();
  expect(onBlur).not.toHaveBeenCalled();
  tooltip.update({ ...options, style: { width: 120 }, 'data-shortcut': 'F1' });
  expect(ref.current).toHaveAttribute('data-shortcut', 'F1');
  expect(ref.current).toHaveStyle({ width: '120px' });
  expect(ref.current).not.toHaveAttribute('hidden');
  expect(ref.current?.style.getPropertyValue('--kit95-tooltip-x')).not.toBe('');
  second.blur();
  expect(onBlur).toHaveBeenCalledOnce();
  fireEvent.mouseEnter(wrapper);
  fireEvent.mouseLeave(wrapper);
  expect(onMouseEnter).toHaveBeenCalledOnce();
  expect(onMouseLeave).toHaveBeenCalledOnce();

  const old = ref.current;
  tooltip.update({
    ...options,
    as: 'aside',
    id: 'help',
    disableMouseListener: true,
    disableFocusListener: true
  });
  expect(old).not.toBeInTheDocument();
  expect(ref.current?.localName).toBe('aside');
  expect(first).toHaveAttribute('aria-describedby', 'help');
  first.focus();
  fireEvent.mouseEnter(wrapper);
  vi.runAllTimers();
  expect(onFocus).toHaveBeenCalledOnce();
  expect(onMouseEnter).toHaveBeenCalledOnce();
  expect(ref.current).toHaveAttribute('hidden');
  tooltip.destroy();
  expect(ref.current).toBeNull();
  expect(first).not.toHaveAttribute('aria-describedby');
});

it.each(['preventDefault', 'stopPropagation'] as const)(
  'keeps the tooltip open when a field handles Escape with %s',
  method => {
    vi.useFakeTimers();
    const host = document.body.appendChild(document.createElement('div'));
    const trigger = document.createElement('input');
    const onClose = vi.fn();
    const tooltip = mountTooltip(host, {
      trigger,
      text: 'Choose a reviewer',
      enterDelay: 0,
      onClose
    });
    onTestFinished(() => {
      tooltip.destroy();
      host.remove();
      vi.useRealTimers();
    });
    trigger.addEventListener('keydown', event => event[method](), {
      once: true
    });
    trigger.focus();
    vi.runAllTimers();
    expect(fireEvent.keyDown(trigger, { key: 'Escape' })).toBe(
      method === 'stopPropagation'
    );
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  }
);

it('does not open after a trigger callback destroys the tooltip', () => {
  vi.useFakeTimers();
  const host = document.createElement('div');
  const onOpen = vi.fn();
  const tooltip = mountTooltip(host, {
    trigger: 'Help',
    text: 'Press F1',
    onMouseEnter: () => tooltip.destroy(),
    onOpen
  });
  const wrapper = host.firstElementChild;
  if (!wrapper) throw new Error('Missing tooltip wrapper');
  fireEvent.mouseEnter(wrapper);
  vi.runAllTimers();
  expect(onOpen).not.toHaveBeenCalled();
  expect(host).toBeEmptyDOMElement();
  vi.useRealTimers();
});
