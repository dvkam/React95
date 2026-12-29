import { act, fireEvent, render, screen } from '@testing-library/react';
import { FileDropField, TransferQueue as RootQueue } from 'kit95';
import { createRef, startTransition, Suspense, use } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import themes from '../../../../packages/kit95/src/common/themes';
import { themesToCss } from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';
import { mountTransferQueue } from './dom';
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

  it.each(['disabled', 'detached', 'enabled'])(
    'recovers focus after the last removal with a %s picker',
    state => {
      const picker = document.createElement('input');
      const group = document.createElement('fieldset');
      group.disabled = state === 'disabled';
      group.append(picker);
      if (state !== 'detached') document.body.append(group);
      onTestFinished(() => group.remove());
      const browseFocusRef = { current: picker };
      const view = (items: TransferItem[]) => (
        <TransferQueue
          items={items}
          onAction={vi.fn()}
          browseFocusRef={browseFocusRef}
        />
      );
      const { rerender } = render(view([first]));
      screen.getByRole('button', { name: 'Cancel proof.pdf' }).focus();
      rerender(view([]));
      expect(
        state === 'enabled' ? picker : screen.getByRole('list')
      ).toHaveFocus();
    }
  );

  it('updates custom actions and callbacks while retaining focus on reused rows', () => {
    const actions: ('cancel' | 'remove')[] = ['cancel'];
    const item = { ...first, actions };
    const old = vi.fn();
    const onAction = vi.fn();
    const onSelectItem = vi.fn();
    const { rerender } = render(
      <TransferQueue items={[item]} onAction={old} onSelectItem={old} />
    );
    const controls = { onAction, onSelectItem };
    const name = screen.getByRole('button', { name: item.name });
    const cancel = screen.getByRole('button', { name: 'Cancel ' + item.name });
    cancel.focus();
    rerender(<TransferQueue items={[item]} {...controls} />);
    expect(cancel).toHaveFocus();
    fireEvent.click(cancel);
    fireEvent.click(name);
    expect(onAction).toHaveBeenCalledWith(item.id, 'cancel');
    expect(onSelectItem).toHaveBeenCalledWith(item.id);
    expect(old).not.toHaveBeenCalled();

    actions[0] = 'remove';
    rerender(<TransferQueue items={[item]} {...controls} />);
    expect(cancel).not.toBeInTheDocument();
    expect(name).toHaveFocus();
    const remove = screen.getByRole('button', { name: 'Remove ' + item.name });
    fireEvent.click(remove);
    expect(onAction).toHaveBeenLastCalledWith(item.id, 'remove');
    remove.focus();
    rerender(<TransferQueue items={[second]} {...controls} />);
    expect(
      screen.getByRole('button', { name: 'Cancel ' + second.name })
    ).toHaveFocus();
  });

  it('uses the committed callbacks when a ref clicks a reordered row', () => {
    const old = vi.fn();
    const onAction = vi.fn();
    const onSelectItem = vi.fn();
    const { rerender, unmount } = render(
      <TransferQueue
        items={[first, second]}
        onAction={old}
        onSelectItem={old}
      />
    );
    const cancel = screen.getByRole('button', {
      name: 'Cancel ' + second.name
    });
    const name = screen.getByText(second.name);
    rerender(
      <TransferQueue
        items={[second, first]}
        onAction={onAction}
        onSelectItem={onSelectItem}
        ref={node => {
          if (!node) return;
          cancel.click();
          name.click();
        }}
      />
    );
    expect(onAction).toHaveBeenCalledWith(second.id, 'cancel');
    expect(onSelectItem).toHaveBeenCalledWith(second.id);
    expect(old).not.toHaveBeenCalled();
    unmount();
    cancel.click();
    name.click();
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onSelectItem).toHaveBeenCalledTimes(1);
  });

  it('keeps the previous callback while a replacement render suspends', async () => {
    const current = vi.fn();
    const next = vi.fn();
    const pending = new Promise<never>(() => {});
    const Wait = vi.fn(function Wait() {
      return use(pending);
    });
    const view = (loading: boolean) => (
      <Suspense fallback='Loading'>
        <TransferQueue items={[first]} onAction={loading ? next : current} />
        {loading && <Wait />}
      </Suspense>
    );
    const { rerender } = render(view(false));
    await act(() => {
      startTransition(() => rerender(view(true)));
      return Promise.resolve();
    });
    expect(Wait).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel proof.pdf' }));
    expect(current).toHaveBeenCalledWith(first.id, 'cancel');
    expect(next).not.toHaveBeenCalled();
  });

  it('ignores plain file names, progress text and clicks stopped in capture', () => {
    const onAction = vi.fn();
    const onSelectItem = vi.fn();
    const { rerender } = render(
      <TransferQueue
        items={[first]}
        onAction={onAction}
        onSelectItem={onSelectItem}
      />
    );
    const name = screen.getByRole('button', { name: first.name });
    name.focus();
    rerender(<TransferQueue items={[first]} onAction={onAction} />);
    expect(name).not.toBeInTheDocument();
    fireEvent.click(screen.getByText(first.name));
    fireEvent.click(screen.getByText('30%'));
    rerender(
      <div onClickCapture={event => event.stopPropagation()}>
        <TransferQueue items={[first]} onAction={onAction} />
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel proof.pdf' }));
    expect(onAction).not.toHaveBeenCalled();
    expect(onSelectItem).not.toHaveBeenCalled();
  });

  it.each(['React', 'DOM'])(
    'ignores clicks inside a disabled fieldset in %s',
    renderer => {
      const fieldset = document.createElement('fieldset');
      document.body.append(fieldset);
      const props = {
        items: [first],
        onAction: vi.fn(),
        onSelectItem: vi.fn()
      };
      const view =
        renderer === 'React'
          ? render(<TransferQueue {...props} />, { container: fieldset })
          : mountTransferQueue(fieldset, props);
      onTestFinished(() => {
        if ('unmount' in view) view.unmount();
        else view.destroy();
        fieldset.remove();
      });
      const name = screen.getByText(first.name);
      const cancel = screen.getByRole('button', {
        name: 'Cancel ' + first.name
      });
      fieldset.disabled = true;
      name.click();
      fireEvent.click(cancel);
      expect(props.onAction).not.toHaveBeenCalled();
      expect(props.onSelectItem).not.toHaveBeenCalled();
      fieldset.disabled = false;
      name.click();
      cancel.click();
      expect(props.onAction).toHaveBeenCalledWith(first.id, 'cancel');
      expect(props.onSelectItem).toHaveBeenCalledWith(first.id);
    }
  );

  it('renders only the meter cells needed for each progress value', () => {
    const view = (item: TransferItem) => (
      <TransferQueue items={[item]} onAction={vi.fn()} />
    );
    const { container, rerender } = render(view(first));
    const meter = container.querySelector('.kit95-transfer-queue__meter');
    expect(meter).toHaveAttribute('aria-hidden', 'true');
    const cells = () =>
      Array.from(meter?.children ?? [], cell =>
        cell.hasAttribute('data-filled')
      );
    expect(cells()).toEqual([true, true]);
    rerender(view({ ...first, phase: 'sending-unknown' }));
    expect(cells()).toEqual([false, false, true, true, true]);
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('value');
    rerender(view({ ...first, phase: 'processing' }));
    expect(cells()).toEqual(Array(8).fill(true));
    rerender(view({ ...first, sent: 0 }));
    expect(cells()).toEqual([]);
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '0');
  });

  it('refreshes labels, selection, progress, pause capability and failure details', () => {
    const onAction = vi.fn();
    const { rerender } = render(
      <TransferQueue items={[first]} onAction={onAction} />
    );
    const changed = { ...first, name: 'revisado.pdf', sent: 80 };
    rerender(
      <TransferQueue
        items={[changed]}
        selectedId={changed.id}
        supportsPause
        onAction={onAction}
      />
    );
    const pause = screen.getByRole('button', { name: 'Pause revisado.pdf' });
    expect(pause.closest('li')).toHaveAttribute('data-selected', 'true');
    expect(
      screen.getByRole('progressbar', {
        name: 'Upload progress for revisado.pdf'
      })
    ).toHaveAttribute('value', '80');
    rerender(
      <TransferQueue
        items={[{ ...changed, phase: 'failed', error: 'Check the file' }]}
        onAction={onAction}
      />
    );
    expect(screen.getByText('Check the file')).toBeInTheDocument();
    rerender(
      <TransferQueue
        items={[{ ...changed, phase: 'failed', error: 'Retry later' }]}
        onAction={onAction}
      />
    );
    expect(screen.getByText('Retry later')).toBeInTheDocument();
    expect(screen.queryByText('Check the file')).not.toBeInTheDocument();
  });

  it('reads transfer fields defined as prototype getters', () => {
    class Upload {
      id = 'a';
      attemptId = 1;
      total = 100;
      get phase() {
        return 'sending' as const;
      }
      get name() {
        return 'Estimate.pdf';
      }
      get sent() {
        return 31;
      }
    }
    const items = [new Upload()];
    render(<TransferQueue items={items} onAction={vi.fn()} />);
    expect(
      screen.getByRole('progressbar', {
        name: 'Upload progress for Estimate.pdf'
      })
    ).toHaveAttribute('value', '31');
  });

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

  it('restores focus from the latest position after a reorder and deletion', () => {
    const third = { ...first, id: 'c', name: 'other.pdf' };
    const view = (items: TransferItem[]) => (
      <TransferQueue items={items} onAction={vi.fn()} />
    );
    const { rerender } = render(view([first, second, third]));
    const moving = screen.getByRole('button', { name: 'Cancel cover.png' });
    moving.focus();
    rerender(view([second, first, third]));
    expect(moving).toHaveFocus();
    rerender(view([first, third]));
    expect(
      screen.getByRole('button', { name: 'Cancel proof.pdf' })
    ).toHaveFocus();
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
