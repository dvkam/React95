import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import * as kit95 from 'kit95';
import { FileDropField, TransferQueue } from 'kit95';
import React from 'react';

import {
  createTransferQueue,
  type TransferItem
} from '../../../internal/renderers/src/TransferQueue/core';
import { PlaygroundTheme } from '../PlaygroundTheme';
import { getContrastRatio, getThemeByKey, THEME_ENTRIES } from '../themes';
import {
  DEFAULT_ACCEPT,
  DEFAULT_MAX_BYTES,
  createInitialTransferItems,
  getTransferThemeTokens
} from './transferCore';
import { TransferDesk } from './TransferDesk';

function makeFile(name: string, size: number, type: string): File {
  const file = new File(['data'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function renderWithTheme(
  ui: React.ReactElement,
  themeKey: 'original' | 'tokyoDark' | 'highContrast' = 'original'
) {
  const theme = getThemeByKey(themeKey);
  return render(<PlaygroundTheme theme={theme}>{ui}</PlaygroundTheme>);
}

describe('Transfer Desk core, FileDropField, and TransferQueue', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('exports both controls but leaves the layout in the playground', () => {
    expect(kit95.FileDropField).toBe(FileDropField);
    expect(kit95.TransferQueue).toBe(TransferQueue);
    expect('TransferDesk' in kit95).toBe(false);
  });

  it('produces identical accepted files, rejections, and spoken summary from picker and drag-and-drop without stealing focus', () => {
    const pickerResults: Array<{
      accepted: string[];
      rejected: Array<{ name: string; reason: string }>;
      summary: string;
    }> = [];
    const dropResults: typeof pickerResults = [];

    const batch = [
      makeFile('banner.png', 1_500_000, 'image/png'),
      makeFile('spec.pdf', 2_000_000, 'application/pdf'),
      makeFile('Poster.pdf', 14 * 1024 * 1024, 'application/pdf'),
      makeFile('notes.txt', 1024, 'text/plain')
    ];

    const { unmount } = renderWithTheme(
      <FileDropField
        accept={DEFAULT_ACCEPT}
        maxBytes={DEFAULT_MAX_BYTES}
        onPick={res =>
          pickerResults.push({
            accepted: res.accepted.map(f => f.name),
            rejected: res.rejected.map(r => ({
              name: r.name,
              reason: r.reason
            })),
            summary: res.summary
          })
        }
      />
    );

    const input = screen.getByLabelText<HTMLInputElement>(
      /Files to upload.*Browse files/i
    );
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { files: batch } });
    // Focus stays on the input (no jump to the first error)
    expect(document.activeElement).toBe(input);
    // Input value reset so choosing the same corrected file works again
    expect(input.value).toBe('');

    // Rejections are rendered with dismiss buttons; dismissing when unfocused leaves focus alone
    expect(screen.getByText(/Poster\.pdf is 14 MB/i)).toBeInTheDocument();
    expect(
      screen.getByText(/notes\.txt is not a PNG or PDF/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss Poster.pdf' }));
    expect(screen.queryByText(/Poster\.pdf is 14 MB/i)).toBeNull();
    expect(document.activeElement).toBe(input);

    unmount();

    // Now test the exact same batch through drag-and-drop
    renderWithTheme(
      <FileDropField
        accept={DEFAULT_ACCEPT}
        maxBytes={DEFAULT_MAX_BYTES}
        onPick={res =>
          dropResults.push({
            accepted: res.accepted.map(f => f.name),
            rejected: res.rejected.map(r => ({
              name: r.name,
              reason: r.reason
            })),
            summary: res.summary
          })
        }
      />
    );

    const dropText = screen.getByText('Drop files here');
    const dropWell = dropText.closest('.kit95-file-drop-field__well');
    expect(dropWell).not.toBeNull();

    // Ignore dragged text/links
    fireEvent.dragEnter(dropWell as HTMLElement, {
      dataTransfer: { types: ['text/plain'], files: [] }
    });
    expect(dropWell).not.toHaveAttribute('data-drag-over', 'true');

    // Dragging files sets drag-over and ignores nested child flicker
    fireEvent.dragEnter(dropWell as HTMLElement, {
      dataTransfer: { types: ['Files'], files: batch }
    });
    expect(dropWell).toHaveAttribute('data-drag-over', 'true');
    expect(screen.getByText('Release to add files')).toBeInTheDocument();

    // Enter child, leave parent -> still drag-over (depth = 1)
    fireEvent.dragEnter(dropText, {
      dataTransfer: { types: ['Files'], files: batch }
    });
    fireEvent.dragLeave(dropText, {
      dataTransfer: { types: ['Files'], files: batch }
    });
    expect(dropWell).toHaveAttribute('data-drag-over', 'true');

    fireEvent.drop(dropWell as HTMLElement, {
      dataTransfer: { types: ['Files'], files: batch }
    });
    expect(dropWell).not.toHaveAttribute('data-drag-over', 'true');

    expect(dropResults).toEqual(pickerResults);
    expect(pickerResults[0]?.accepted).toEqual(['banner.png', 'spec.pdf']);
    expect(pickerResults[0]?.summary).toBe('Two files added. Two rejected.');
  });

  it('recovers focus across Dismiss buttons and back to Browse when a focused rejection is dismissed', () => {
    const batch = [
      makeFile('Poster.pdf', 14 * 1024 * 1024, 'application/pdf'),
      makeFile('notes.txt', 1024, 'text/plain')
    ];

    renderWithTheme(
      <FileDropField
        accept={DEFAULT_ACCEPT}
        maxBytes={DEFAULT_MAX_BYTES}
        onPick={() => {}}
      />
    );

    const input = screen.getByLabelText<HTMLInputElement>(
      /Files to upload.*Browse files/i
    );
    fireEvent.change(input, { target: { files: batch } });

    const firstDismiss = screen.getByRole('button', {
      name: 'Dismiss Poster.pdf'
    });
    const secondDismiss = screen.getByRole('button', {
      name: 'Dismiss notes.txt'
    });

    // Focus first Dismiss and activate -> focus moves to second Dismiss
    firstDismiss.focus();
    expect(document.activeElement).toBe(firstDismiss);
    fireEvent.click(firstDismiss);
    expect(document.activeElement).toBe(secondDismiss);

    // Activate remaining focused Dismiss -> focus returns to Browse input
    fireEvent.click(secondDismiss);
    expect(document.activeElement).toBe(input);
  });

  it('starts only one new attempt on rapid double Retry and ignores stale failure events', () => {
    const queue = createTransferQueue(createInitialTransferItems());
    const first = queue.start('tx-map');
    expect(first?.item).toMatchObject({ attemptId: 2, phase: 'sending' });
    expect(first?.item).not.toHaveProperty('error');
    expect(queue.start('tx-map')).toBeNull();
    expect(first?.report({ type: 'failed', error: 'Offline' })).toBe(true);
    const second = queue.start('tx-map');
    expect(second?.report({ type: 'complete' })).toBe(true);
    expect(first?.report({ type: 'failed', error: 'Late timeout' })).toBe(
      false
    );
    expect(
      queue.getSnapshot().map(({ phase, attemptId }) => [phase, attemptId])
    ).toEqual([
      ['complete', 1],
      ['complete', 1],
      ['complete', 3]
    ]);
  });

  it('omits value on native progress when total is unknown and hides ornamental meter', () => {
    const items: TransferItem[] = [
      {
        id: 'tx-unknown',
        attemptId: 1,
        name: 'archive.pdf',
        phase: 'sending-unknown'
      },
      {
        id: 'tx-known',
        attemptId: 1,
        name: 'map.png',
        phase: 'sending',
        sent: 38,
        total: 100
      }
    ];

    renderWithTheme(<TransferQueue items={items} onAction={() => {}} />);

    const unknownProgress = screen.getByRole('progressbar', {
      name: 'Upload progress for archive.pdf'
    });
    expect(unknownProgress.hasAttribute('value')).toBe(false);
    expect(screen.getByText('Waiting for server')).toBeInTheDocument();

    const knownProgress = screen.getByRole('progressbar', {
      name: 'Upload progress for map.png'
    });
    expect(knownProgress.getAttribute('value')).toBe('38');
    expect(screen.getByText('38% sent')).toBeInTheDocument();

    const meters = document.querySelectorAll('.kit95-transfer-queue__meter');
    expect(meters.length).toBe(2);
    meters.forEach(meter => {
      expect(meter.getAttribute('aria-hidden')).toBe('true');
    });
  });

  it('recovers focus on removing a focused row (next -> previous -> Browse) and when a focused action disappears', () => {
    function Harness() {
      const browseRef = React.useRef<HTMLInputElement | null>(null);
      const [items, setItems] = React.useState<TransferItem[]>([
        { id: 'r1', attemptId: 1, name: 'first.png', phase: 'queued' },
        { id: 'r2', attemptId: 1, name: 'second.png', phase: 'queued' },
        {
          id: 'r3',
          attemptId: 1,
          name: 'third.png',
          phase: 'sending',
          sent: 50,
          total: 100
        }
      ]);

      return (
        <div>
          <input ref={browseRef} aria-label='Browse trigger' type='file' />
          <button
            type='button'
            onClick={() =>
              setItems(prev =>
                prev.map(i =>
                  i.id === 'r3'
                    ? { ...i, phase: 'processing', sent: 100, total: 100 }
                    : i
                )
              )
            }
          >
            Finish r3 bytes
          </button>
          <TransferQueue
            items={items}
            browseFocusRef={browseRef}
            onAction={(id, action) => {
              if (action === 'remove') {
                setItems(prev => prev.filter(i => i.id !== id));
              }
            }}
          />
        </div>
      );
    }

    renderWithTheme(<Harness />);

    // 1. Focus Remove on first row -> remove -> focus moves to next row's Remove
    const removeFirst = screen.getByRole('button', {
      name: 'Remove first.png'
    });
    removeFirst.focus();
    fireEvent.click(removeFirst);
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Remove second.png' })
    );

    // 2. Focus Cancel on r3 -> automatic update removes Cancel -> focus moves to r3 filename
    const cancelThird = screen.getByRole('button', {
      name: 'Cancel third.png'
    });
    cancelThird.focus();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Finish r3 bytes' }));
    });
    expect(document.activeElement).toBe(
      screen.getByText('third.png').closest('[data-name]')
    );

    // 3. Remove last remaining removable row (second.png) -> no row actions left -> focus moves to Browse
    const removeSecond = screen.getByRole('button', {
      name: 'Remove second.png'
    });
    removeSecond.focus();
    fireEvent.click(removeSecond);
    expect(document.activeElement).toBe(
      screen.getByLabelText('Browse trigger')
    );
  });

  it('retries failed map.png end-to-end in TransferDesk and retains queue when closed', () => {
    vi.useFakeTimers();
    const theme = getThemeByKey('original');
    render(
      <PlaygroundTheme theme={theme}>
        <TransferDesk theme={theme} themeKey='original' stepDelayMs={100} />
      </PlaygroundTheme>
    );

    // Initial state: 2 uploaded, 1 failed
    expect(screen.getByText('2 of 3 uploaded')).toBeInTheDocument();
    expect(screen.getByText('1 needs attention')).toBeInTheDocument();
    expect(
      screen.getByText('Connection lost. Check your connection.')
    ).toBeInTheDocument();

    // Retry map.png
    const retryBtn = screen.getByRole('button', { name: 'Retry map.png' });
    fireEvent.click(retryBtn);

    // Advance through simulated upload & verification + stale attempt 1 timeout
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByText('3 of 3 uploaded')).toBeInTheDocument();
    expect(screen.getByText('All files uploaded')).toBeInTheDocument();

    // Close window hides Transfers while host retains queue
    fireEvent.click(screen.getByRole('button', { name: 'Close transfers' }));
    expect(
      screen.getByText(/Transfers hidden\. Queue retained/i)
    ).toBeInTheDocument();

    // Reopen restores exact completed queue
    fireEvent.click(screen.getByRole('button', { name: 'Reopen Transfers' }));
    const queue = screen.getByRole('list', { name: 'Transfer queue' });
    expect(within(queue).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('3 of 3 uploaded')).toBeInTheDocument();
  });

  it('completes two additions in one batch and a retry under StrictMode with one announcement each', () => {
    vi.useFakeTimers();
    const theme = getThemeByKey('original');
    render(
      <React.StrictMode>
        <PlaygroundTheme theme={theme}>
          <TransferDesk theme={theme} themeKey='original' stepDelayMs={100} />
        </PlaygroundTheme>
      </React.StrictMode>
    );

    // Retry map.png under StrictMode
    fireEvent.click(screen.getByRole('button', { name: 'Retry map.png' }));
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.getByText('3 of 3 uploaded')).toBeInTheDocument();
    const statusRegion = screen.getByRole('status');
    expect(statusRegion.textContent).toBe('map.png uploaded. 3 of 3 uploaded.');

    // Add two valid files in one batch under StrictMode
    fireEvent.click(screen.getByRole('button', { name: 'Add mixed batch' }));
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.getByText('5 of 5 uploaded')).toBeInTheDocument();
    expect(screen.getByText('All files uploaded')).toBeInTheDocument();
    expect(statusRegion.textContent).toBe('2 files uploaded. 5 of 5 uploaded.');
  });

  it('guarantees WCAG contrast targets across all 59 themes including original, tokyoDark, and highContrast', () => {
    for (const entry of THEME_ENTRIES) {
      const tokens = getTransferThemeTokens(entry.theme);
      expect(
        getContrastRatio(tokens.shellFg, tokens.shellBg),
        `${entry.key} shell text`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        getContrastRatio(tokens.wellFg, tokens.wellBg),
        `${entry.key} well text`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        getContrastRatio(tokens.selectedFg, tokens.selectedBg),
        `${entry.key} selected row text`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        getContrastRatio(tokens.selectedFocusOutline, tokens.selectedBg),
        `${entry.key} selected focus outline`
      ).toBeGreaterThanOrEqual(3);
      expect(
        getContrastRatio(tokens.focusOutline, tokens.wellBg),
        `${entry.key} well focus outline`
      ).toBeGreaterThanOrEqual(3);
      expect(
        getContrastRatio(tokens.progressFill, tokens.progressTrackBg),
        `${entry.key} progress fill`
      ).toBeGreaterThanOrEqual(3);
      expect(
        getContrastRatio(tokens.progressBorder, tokens.progressTrackBg),
        `${entry.key} progress extent boundary`
      ).toBeGreaterThanOrEqual(3);
      expect(
        getContrastRatio(tokens.errorFg, tokens.wellBg),
        `${entry.key} error text`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('supports study width presets (320, 390, 760), RTL, 200% text, mixed batch, and reset', () => {
    const onSelectTheme = vi.fn();
    const theme = getThemeByKey('original');
    render(
      <PlaygroundTheme theme={theme}>
        <TransferDesk
          theme={theme}
          themeKey='original'
          onSelectTheme={onSelectTheme}
        />
      </PlaygroundTheme>
    );

    const frame = document.querySelector('.td-viewport-frame');
    expect(frame).toHaveAttribute('data-width', 'fluid');

    fireEvent.click(screen.getByRole('button', { name: '320 px' }));
    expect(frame).toHaveAttribute('data-width', '320');

    fireEvent.click(screen.getByRole('button', { name: 'RTL' }));
    expect(frame).toHaveAttribute('dir', 'rtl');

    fireEvent.click(screen.getByRole('button', { name: '200% text' }));
    expect(frame).toHaveAttribute('data-text-zoom', '200');
    const allStyles = readFileSync(
      join(import.meta.dirname, 'transferDesk.css'),
      'utf8'
    );
    expect(allStyles).toContain(
      ".td-viewport-frame[data-text-zoom='200'] .td-window button"
    );
    expect(allStyles).toContain('height: auto;');
    expect(allStyles).toContain('@container transfer-desk (max-width: 30rem)');

    fireEvent.click(screen.getByRole('button', { name: 'Tokyo Dark' }));
    expect(onSelectTheme).toHaveBeenCalledWith('tokyoDark');

    fireEvent.click(screen.getByRole('button', { name: 'Add mixed batch' }));
    expect(screen.getByText(/Poster\.pdf is 14 MB/i)).toBeInTheDocument();
    expect(screen.getByText('banner.png')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset example' }));
    expect(screen.queryByText('banner.png')).toBeNull();
    expect(screen.getByText('2 of 3 uploaded')).toBeInTheDocument();
  });
});
