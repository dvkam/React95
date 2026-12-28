import { within } from '@testing-library/react';

import { mountTransferQueue, type TransferItem } from './dom';

const first: TransferItem = {
  id: 'a',
  name: 'a.pdf',
  attemptId: 1,
  phase: 'sending',
  sent: 2,
  total: 4
};
const second: TransferItem = {
  id: 'b',
  name: 'b.pdf',
  attemptId: 1,
  phase: 'queued'
};

it('preserves active actions during progress and moves focus when controls disappear', () => {
  const host = document.createElement('div');
  const browseFocus = document.createElement('input');
  document.body.append(host, browseFocus);
  const ui = within(host);
  const onAction = vi.fn();
  const onSelectItem = vi.fn();
  const options = {
    items: [first, second],
    onAction,
    browseFocus,
    supportsPause: true,
    onSelectItem,
    selectedId: 'a'
  };
  const view = mountTransferQueue(host, options);
  const button = (name: string) => ui.getByRole('button', { name });
  expect(button('a.pdf')).toHaveAttribute('aria-pressed', 'true');
  button('b.pdf').click();
  expect(onSelectItem).toHaveBeenCalledWith('b');
  const progress = ui.getByRole('progressbar', {
    name: 'Upload progress for a.pdf'
  });
  expect(progress).toHaveAttribute('value', '50');
  const cancel = button('Cancel a.pdf');
  cancel.focus();
  const latest = vi.fn();
  view.update({
    ...options,
    items: [second, { ...first, phase: 'sending-unknown' }],
    onAction: latest
  });
  expect(progress).not.toHaveAttribute('value');
  expect(cancel).toHaveFocus();
  cancel.click();
  expect(latest).toHaveBeenCalledWith('a', 'cancel');
  view.update({
    ...options,
    items: [second, { ...first, phase: 'processing' }]
  });
  expect(button('a.pdf')).toHaveFocus();
  view.update({ ...options, items: [second] });
  const remove = button('Remove b.pdf');
  expect(remove).toHaveFocus();
  view.update({ ...options, items: [] });
  expect(browseFocus).toHaveFocus();
  expect(
    ui.getByText('No files in the transfer queue yet.')
  ).toBeInTheDocument();
  view.destroy();
  remove.click();
  cancel.click();
  expect(onAction).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledTimes(1);
  expect(host).toBeEmptyDOMElement();
  host.remove();
  browseFocus.remove();
});

it('groups current outcomes and cancels pending announcements on teardown', () => {
  vi.useFakeTimers();
  const host = document.createElement('div');
  const options = { items: [first, second], onAction: vi.fn() };
  const view = mountTransferQueue(host, options);
  try {
    const status = within(host).getByRole('status');
    const retry = { ...first, attemptId: 2 };
    view.update({
      ...options,
      items: [{ ...first, phase: 'failed', error: 'Try later' }, second]
    });
    expect(within(host).getByText('Try later')).toBeDefined();
    view.update({ ...options, items: [retry, second] });
    vi.advanceTimersByTime(100);
    expect(status).toBeEmptyDOMElement();
    const uploaded = { ...retry, phase: 'complete' } as const;
    view.update({ ...options, items: [uploaded, second] });
    view.update({
      ...options,
      items: [uploaded, { ...second, phase: 'complete' }]
    });
    vi.advanceTimersByTime(100);
    expect(status).toHaveTextContent('2 files uploaded. 2 of 2 uploaded.');
    view.update({ ...options, items: [{ ...first, phase: 'failed' }] });
    view.destroy();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    view.destroy();
    vi.useRealTimers();
  }
});

it('uses the current picker after a remount and falls back to the list when disabled', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const browseFocusRef = { current: document.createElement('input') };
  const ref = vi.fn();
  const options = {
    items: [second],
    onAction: vi.fn(),
    ref,
    browseFocusRef,
    style: { '--kit95-transfer-ink': '#123456' }
  };
  const view = mountTransferQueue(host, options);
  const picker = document.createElement('input');
  host.append(picker);
  browseFocusRef.current = picker;
  const ui = within(host);
  const wrapper = host.firstElementChild;
  expect(ref).toHaveBeenCalledWith(wrapper);
  expect(wrapper).toHaveStyle({ '--kit95-transfer-ink': '#123456' });
  ui.getByRole('button').focus();
  view.update({ ...options, items: [] });
  expect(picker).toHaveFocus();
  view.update(options);
  picker.disabled = true;
  ui.getByRole('button').focus();
  view.update({ ...options, items: [] });
  expect(ui.getByRole('list')).toHaveFocus();
  expect(ref).toHaveBeenCalledTimes(1);
  view.destroy();
  expect(ref).toHaveBeenLastCalledWith(null);
  host.remove();
});
