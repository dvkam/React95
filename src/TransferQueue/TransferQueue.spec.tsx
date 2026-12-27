import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { injectStyle } from '../../test/injectStyle';
import themes from '../common/themes';
import { themesToCss } from '../common/themes/css';
import { FileDropField, TransferQueue as RootQueue } from '../index';
import { TransferQueue, type TransferItem } from './TransferQueue';

import transferQueueCss from './TransferQueue.css?raw';

beforeAll(() =>
  injectStyle([themesToCss(themes), transferQueueCss].join('\n'))
);
const first: TransferItem = {
  id: 'a',
  attemptId: 1,
  name: 'proof.pdf',
  phase: 'sending',
  total: 100,
  sent: 30
};
const second: TransferItem = { ...first, id: 'b', name: 'cover.png' };

describe('TransferQueue', () => {
  afterEach(() => vi.useRealTimers());

  it('coalesces completions without announcing progress or stale failures', () => {
    vi.useFakeTimers();
    const view = (items: TransferItem[]) => (
      <TransferQueue items={items} onAction={() => {}} />
    );
    const { rerender } = render(view([first, second]));
    const status = screen.getByRole('status');
    rerender(view([{ ...first, sent: 60 }, second]));
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(status.textContent).toBe('');
    rerender(view([{ ...first, phase: 'failed' }, second]));
    const retry = { ...first, attemptId: 2 };
    rerender(view([retry, second]));
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(status.textContent).toBe('');
    const complete = { ...retry, phase: 'complete' } as const;
    rerender(view([complete, second]));
    rerender(view([complete, { ...second, phase: 'complete' }]));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(status.textContent).toBe('2 files uploaded. 2 of 2 uploaded.');
  });

  it('returns to the previous action if there is no next one and leaves external focus alone', () => {
    const view = (items: TransferItem[]) => (
      <>
        <button type='button'>Outside</button>
        <TransferQueue items={items} onAction={() => {}} />
      </>
    );
    const { rerender } = render(view([first, second]));
    screen.getByRole('button', { name: 'Cancel cover.png' }).focus();
    rerender(view([first]));
    expect(
      screen.getByRole('button', { name: 'Cancel proof.pdf' })
    ).toHaveFocus();
    const outside = screen.getByRole('button', { name: 'Outside' });
    outside.focus();
    rerender(view([{ ...first, phase: 'processing' }]));
    expect(outside).toHaveFocus();
  });

  it('does not reclaim focus after a user leaves the list for the page body', async () => {
    const { rerender } = render(
      <TransferQueue items={[first]} onAction={() => {}} />
    );
    const cancel = screen.getByRole('button', { name: 'Cancel proof.pdf' });
    cancel.focus();
    cancel.blur();
    await Promise.resolve();
    rerender(
      <TransferQueue
        items={[{ ...first, phase: 'processing' }]}
        onAction={() => {}}
      />
    );
    expect(document.body).toHaveFocus();
  });

  it('does not inject styles on the standalone path', () => {
    const html = renderToString(
      <TransferQueue items={[first]} onAction={() => {}} />
    );
    expect(html).not.toContain('<style');
    expect(html).toContain('Upload progress for proof.pdf');
  });

  it('hydrates queues in nested themes with unique picker IDs and working refs', async () => {
    const onAction = vi.fn();
    const picker = createRef<HTMLInputElement>();
    const queue = createRef<HTMLDivElement>();
    const view = (
      <div data-kit95-theme='original'>
        <FileDropField ref={picker} onPick={() => {}} />
        <RootQueue ref={queue} items={[first]} onAction={onAction} />
        <div data-kit95-theme='highContrast'>
          <FileDropField onPick={() => {}} />
          <RootQueue items={[second]} onAction={onAction} />
        </div>
      </div>
    );
    const container = document.createElement('div');
    document.body.append(container);
    try {
      const html = renderToString(view);
      expect(html).not.toContain('<style');
      expect(transferQueueCss.match(/@container/g)).toHaveLength(1);
      container.innerHTML = html;
      const inputs = container.querySelectorAll('input');
      expect(inputs[0]?.id).not.toBe(inputs[1]?.id);
      const issues = vi.fn();
      const root = await act(() =>
        Promise.resolve(
          hydrateRoot(container, view, { onRecoverableError: issues })
        )
      );
      try {
        expect(issues).not.toHaveBeenCalled();
        expect(picker.current).toBe(inputs[0]);
        expect(queue.current).toBe(
          container.querySelector('.kit95-transfer-queue')
        );
        const wells = container.querySelectorAll('.kit95-transfer-queue');
        expect(wells[0]).toHaveStyle({
          backgroundColor: themes.original.canvas
        });
        expect(wells[1]).toHaveStyle({
          backgroundColor: themes.highContrast.canvas
        });
        fireEvent.click(
          screen.getByRole('button', { name: 'Cancel cover.png' })
        );
        expect(onAction).toHaveBeenCalledWith('b', 'cancel');
      } finally {
        act(() => root.unmount());
      }
    } finally {
      container.remove();
    }
  });
});
