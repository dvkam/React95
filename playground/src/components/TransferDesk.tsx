import {
  Button,
  FileDropField,
  Frame,
  TransferQueue,
  Window,
  WindowHeader
} from 'kit95';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from 'react';

import {
  validateFiles,
  type FilePickResult,
  type FileRejection
} from '../../../src/FileDropField/core';
import {
  createTransferQueue,
  coalesceBatchAnnouncement,
  getBatchSummary,
  type TransferAction,
  type TransferAttempt,
  type TransferAttemptEvent
} from '../../../src/TransferQueue/core';
import type { Theme, ThemeKey } from '../themes';
import type { PlaygroundStatus } from '../types';
import {
  createInitialTransferItems,
  DEFAULT_ACCEPT,
  DEFAULT_MAX_BYTES,
  getTransferThemeTokens
} from './transferCore';

import transferDeskCss from './transferDesk.css?raw';

export type StudyWidth = 'fluid' | '760' | '390' | '320';
export type FailureMode = 'none' | 'offline' | 'verify';

export type TransferDeskProps = {
  theme: Theme;
  themeKey?: ThemeKey;
  onSelectTheme?: (key: ThemeKey) => void;
  onStatus?: React.Dispatch<React.SetStateAction<PlaygroundStatus>>;
  stepDelayMs?: number;
};

const SHARED_FOLDERS = [
  'Team / Artwork',
  'Team / Print proofs',
  'Shared / Launch assets'
] as const;

const FIXTURE_THEMES: ReadonlyArray<{ key: ThemeKey; label: string }> = [
  { key: 'original', label: 'Original' },
  { key: 'tokyoDark', label: 'Tokyo Dark' },
  { key: 'highContrast', label: 'High Contrast' }
];

function createSyntheticFile(name: string, size: number, type: string): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

export function TransferDesk({
  theme,
  themeKey,
  onSelectTheme,
  onStatus,
  stepDelayMs = 260
}: TransferDeskProps) {
  const [queue] = useState(() =>
    createTransferQueue(createInitialTransferItems())
  );
  const items = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    queue.getSnapshot
  );
  const [rejections, setRejections] = useState<FileRejection[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>('tx-map');
  const [folderIndex, setFolderIndex] = useState(0);
  const [windowOpen, setWindowOpen] = useState(true);
  const [studyWidth, setStudyWidth] = useState<StudyWidth>('fluid');
  const [rtl, setRtl] = useState(false);
  const [textZoom200, setTextZoom200] = useState(false);
  const [failureMode, setFailureMode] = useState<FailureMode>('none');
  const [liveMessage, setLiveMessage] = useState('');

  const browseInputRef = useRef<HTMLInputElement | null>(null);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (restoreFocus.current) {
      restoreFocus.current = false;
      (windowOpen ? browseInputRef.current : reopenRef.current)?.focus();
    }
  }, [windowOpen]);

  function closeTransfers() {
    restoreFocus.current = true;
    setWindowOpen(false);
    onStatus?.('Transfers window hidden. Queue retained in background.');
  }

  const timersRef = useRef<Set<number>>(new Set());
  const nextIdRef = useRef(1);
  const pendingOutcomesRef = useRef(
    new Map<string, { name: string; outcome: 'uploaded' | 'failed' }>()
  );
  const pendingFrame = useRef<number | null>(null);
  const coalesceTimerRef = useRef<number | null>(null);

  const folder = SHARED_FOLDERS[folderIndex] ?? SHARED_FOLDERS[0];
  const tokens = useMemo(() => getTransferThemeTokens(theme), [theme]);
  const summary = useMemo(() => getBatchSummary(items), [items]);

  const announce = useCallback((message: string) => {
    if (!message) return;
    setLiveMessage('');
    if (pendingFrame.current !== null)
      cancelAnimationFrame(pendingFrame.current);
    pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = null;
      setLiveMessage(message);
    });
  }, []);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current.clear();
    if (coalesceTimerRef.current !== null) {
      window.clearTimeout(coalesceTimerRef.current);
      coalesceTimerRef.current = null;
    }
    pendingOutcomesRef.current.clear();
    if (pendingFrame.current !== null)
      cancelAnimationFrame(pendingFrame.current);
  }, []);

  useEffect(
    () => () => {
      clearAllTimers();
      queue.reset(createInitialTransferItems());
    },
    [clearAllTimers, queue]
  );

  const queueOutcomeAnnouncement = useCallback(
    (id: string, name: string, outcome: 'uploaded' | 'failed') => {
      pendingOutcomesRef.current.set(id, { name, outcome });
      if (coalesceTimerRef.current !== null) {
        window.clearTimeout(coalesceTimerRef.current);
      }
      coalesceTimerRef.current = window.setTimeout(() => {
        coalesceTimerRef.current = null;
        const batch = Array.from(pendingOutcomesRef.current.values());
        pendingOutcomesRef.current.clear();
        const latestSummary = getBatchSummary(queue.getSnapshot());
        const message = coalesceBatchAnnouncement(batch, latestSummary);
        announce(message);
      }, 80);
    },
    [announce, queue]
  );

  function report(attempt: TransferAttempt, event: TransferAttemptEvent) {
    if (!attempt.report(event)) return;
    if (event.type !== 'complete' && event.type !== 'failed') return;
    const { id, attemptId, name } = attempt.item;
    const outcome = event.type === 'complete' ? 'uploaded' : 'failed';
    queueOutcomeAnnouncement(id, name, outcome);
    onStatus?.(current =>
      typeof current !== 'string' &&
      current.kind === 'retry' &&
      current.id === id &&
      current.attemptId === attemptId
        ? { kind: 'outcome', text: `${name} ${outcome}.` }
        : current
    );
  }

  function runSimulatedTransport(attempt: TransferAttempt, mode: FailureMode) {
    const { item, signal } = attempt;
    const total = item.size ?? item.total ?? 0;
    function schedule(step: number, event: TransferAttemptEvent) {
      const timer = window.setTimeout(() => {
        timersRef.current.delete(timer);
        signal.removeEventListener('abort', cancel);
        report(attempt, event);
      }, stepDelayMs * step);
      function cancel() {
        window.clearTimeout(timer);
        timersRef.current.delete(timer);
      }
      signal.addEventListener('abort', cancel, { once: true });
      timersRef.current.add(timer);
    }
    if (mode === 'offline') {
      schedule(1, { type: 'progress', sent: Math.round(total * 0.38), total });
      schedule(2, {
        type: 'failed',
        error: 'Connection lost. Check your connection.'
      });
      // A late response from this attempt must never replace a retry.
      schedule(7, {
        type: 'failed',
        error: 'Stale timeout from previous attempt.'
      });
      return;
    }
    schedule(1, { type: 'progress', sent: Math.round(total * 0.35), total });
    schedule(2, { type: 'progress', sent: Math.round(total * 0.78), total });
    schedule(3, { type: 'processing', total });
    schedule(
      4,
      mode === 'verify'
        ? {
            type: 'failed',
            error: 'Verification failed. Checksum mismatch on server.'
          }
        : { type: 'complete', destinationLabel: `${folder} / ${item.name}` }
    );
  }

  function handlePick(result: FilePickResult) {
    if (result.rejected.length)
      setRejections(previous => [...previous, ...result.rejected]);
    if (result.accepted.length) {
      for (const row of queue.enqueue(result.accepted)) {
        const attempt = queue.start(row.id);
        if (attempt) runSimulatedTransport(attempt, failureMode);
      }
    }
    if (result.summary) {
      announce(result.summary);
      onStatus?.({ kind: 'outcome', text: `Transfers: ${result.summary}` });
    }
  }

  function handleAction(id: string, action: TransferAction) {
    const current = queue.getSnapshot().find(item => item.id === id);
    if (!current) return;
    if (action === 'retry' && current.phase === 'failed') {
      const attempt = queue.start(id);
      if (!attempt) return;
      pendingOutcomesRef.current.delete(id);
      runSimulatedTransport(
        attempt,
        failureMode === 'offline' ? 'none' : failureMode
      );
      onStatus?.({
        kind: 'retry',
        text: `Retrying ${current.name}.`,
        id,
        attemptId: attempt.item.attemptId
      });
    } else if (action === 'cancel' && queue.cancel(id)) {
      announce(`${current.name} cancelled.`);
      onStatus?.({ kind: 'outcome', text: `Cancelled ${current.name}.` });
    } else if (action === 'remove') {
      pendingOutcomesRef.current.delete(id);
      queue.remove(id);
      if (selectedId === id) setSelectedId(null);
      announce(`${current.name} removed.`);
      onStatus?.({
        kind: 'outcome',
        text: `Removed ${current.name} from queue.`
      });
    } else if (action === 'open') {
      onStatus?.(`Opened ${current.destinationLabel ?? current.name}.`);
    }
  }

  const handleAddMixedBatch = () => {
    const syntheticFiles = [
      createSyntheticFile('banner.png', 1_800_000, 'image/png'),
      createSyntheticFile('spec.pdf', 3_200_000, 'application/pdf'),
      createSyntheticFile('Poster.pdf', 14 * 1024 * 1024, 'application/pdf'),
      createSyntheticFile('notes.txt', 24_000, 'text/plain')
    ];
    const result = validateFiles(syntheticFiles, {
      accept: DEFAULT_ACCEPT,
      maxBytes: DEFAULT_MAX_BYTES,
      multiple: true,
      existingNames: queue.getSnapshot().map(item => item.name)
    });
    handlePick(result);
  };

  const handleSimulateFailure = () => {
    for (const item of queue.getSnapshot()) {
      const attempt = queue.activeAttempt(item.id);
      if (attempt) {
        report(attempt, {
          type: 'failed',
          error: 'Connection lost. Check your connection.'
        });
        onStatus?.({
          kind: 'outcome',
          text: `Simulated connection failure for ${item.name}.`
        });
        return;
      }
    }
    const [row] = queue.enqueue([
      { name: `diagram-${nextIdRef.current++}.png`, size: 5_200_000 }
    ]);
    if (!row) return;
    const attempt = queue.start(row.id);
    if (attempt) {
      runSimulatedTransport(attempt, 'offline');
      onStatus?.('Queued synthetic upload that will fail at 38%.');
    }
  };

  const handleReset = () => {
    clearAllTimers();
    queue.reset(createInitialTransferItems());
    setRejections([]);
    setSelectedId('tx-map');
    setFolderIndex(0);
    setFailureMode('none');
    setWindowOpen(true);
    announce('Transfer example reset.');
    onStatus?.({ kind: 'outcome', text: 'Transfer Desk example reset.' });
  };

  const cssVars = {
    '--td-shell-bg': tokens.shellBg,
    '--td-shell-fg': tokens.shellFg,
    '--kit95-transfer-shell-ink': tokens.shellFg,
    '--kit95-transfer-ink': tokens.wellFg,
    '--kit95-transfer-selection': tokens.selectedBg,
    '--kit95-transfer-selection-ink': tokens.selectedFg,
    '--kit95-transfer-fill': tokens.progressFill,
    '--kit95-transfer-error': tokens.errorFg,
    '--td-border-light': tokens.borderLight,
    '--td-border-dark': tokens.borderDark,
    '--td-border-lightest': tokens.borderLightest,
    '--td-border-darkest': tokens.borderDarkest
  } as React.CSSProperties;

  const existingNames = useMemo(() => items.map(item => item.name), [items]);

  return (
    <div className='td-study-shell' style={cssVars}>
      <style>{transferDeskCss}</style>
      <Frame variant='well' className='td-study-controls'>
        <div className='td-study-group' role='group' aria-label='Study width'>
          <span className='td-study-label'>Width:</span>
          {(['fluid', '760', '390', '320'] as const).map(width => (
            <Button
              key={width}
              type='button'
              size='sm'
              active={studyWidth === width}
              aria-pressed={studyWidth === width}
              onClick={() => setStudyWidth(width)}
            >
              {width === 'fluid' ? 'Fluid' : `${width} px`}
            </Button>
          ))}
        </div>

        {onSelectTheme && (
          <div
            className='td-study-group'
            role='group'
            aria-label='Fixture themes'
          >
            <span className='td-study-label'>Fixture theme:</span>
            {FIXTURE_THEMES.map(entry => (
              <Button
                key={entry.key}
                type='button'
                size='sm'
                active={themeKey === entry.key}
                aria-pressed={themeKey === entry.key}
                onClick={() => onSelectTheme(entry.key)}
              >
                {entry.label}
              </Button>
            ))}
          </div>
        )}

        <div
          className='td-study-group'
          role='group'
          aria-label='Transfer simulator controls'
        >
          <Button type='button' size='sm' onClick={handleAddMixedBatch}>
            Add mixed batch
          </Button>
          <Button type='button' size='sm' onClick={handleSimulateFailure}>
            Simulate failure
          </Button>
          <Button
            type='button'
            size='sm'
            active={failureMode === 'verify'}
            aria-pressed={failureMode === 'verify'}
            onClick={() =>
              setFailureMode(prev => (prev === 'verify' ? 'none' : 'verify'))
            }
          >
            Verify fail
          </Button>
          <Button
            type='button'
            size='sm'
            active={rtl}
            aria-pressed={rtl}
            onClick={() => setRtl(v => !v)}
          >
            RTL
          </Button>
          <Button
            type='button'
            size='sm'
            active={textZoom200}
            aria-pressed={textZoom200}
            onClick={() => setTextZoom200(v => !v)}
          >
            200% text
          </Button>
          <Button type='button' size='sm' onClick={handleReset}>
            Reset example
          </Button>
        </div>
      </Frame>

      <div
        className='td-viewport-frame'
        data-width={studyWidth}
        data-text-zoom={textZoom200 ? '200' : undefined}
        dir={rtl ? 'rtl' : 'ltr'}
      >
        {windowOpen ? (
          <Window className='td-window'>
            <WindowHeader className='td-window-header'>
              <div className='td-window-title'>
                <span aria-hidden='true'>■</span>
                <span>Transfers</span>
              </div>
              <Button
                type='button'
                size='sm'
                className='td-close-x'
                aria-label='Close transfers'
                onClick={closeTransfers}
              >
                ×
              </Button>
            </WindowHeader>

            <div className='td-window-body'>
              <div className='td-folder-row'>
                <div className='td-folder-info'>
                  <span className='td-folder-label'>Shared folder</span>
                  <span className='td-folder-path'>{folder}</span>
                </div>
                <Button
                  type='button'
                  size='sm'
                  className='td-action-btn'
                  onClick={() => {
                    const nextIdx = (folderIndex + 1) % SHARED_FOLDERS.length;
                    const nextFolder =
                      SHARED_FOLDERS[nextIdx] ?? SHARED_FOLDERS[0];
                    setFolderIndex(nextIdx);
                    announce(`Shared folder changed to ${nextFolder}.`);
                    onStatus?.({
                      kind: 'outcome',
                      text: `Shared folder changed to ${nextFolder}.`
                    });
                  }}
                >
                  Change…
                </Button>
              </div>

              <FileDropField
                accept={DEFAULT_ACCEPT}
                maxBytes={DEFAULT_MAX_BYTES}
                multiple
                existingNames={existingNames}
                onPick={handlePick}
                rejections={rejections}
                onDismissRejection={id =>
                  setRejections(prev => prev.filter(item => item.id !== id))
                }
                ref={browseInputRef}
                announceInternally={false}
              />

              <TransferQueue
                items={items}
                selectedId={selectedId}
                onSelectItem={id =>
                  setSelectedId(prev => (prev === id ? null : id))
                }
                onAction={handleAction}
                browseFocusRef={browseInputRef}
                announceInternally={false}
              />

              <div className='td-footer'>
                <div className='td-status-panes'>
                  <div className='td-status-pane'>{summary.primaryText}</div>
                  <div className='td-status-pane'>{summary.secondaryText}</div>
                </div>
                <Button
                  type='button'
                  className='td-footer-close'
                  onClick={closeTransfers}
                >
                  Close
                </Button>
              </div>
            </div>
          </Window>
        ) : (
          <div className='td-closed-banner'>
            <span>
              Transfers hidden. Queue retained ({summary.primaryText},{' '}
              {summary.secondaryText}).
            </span>
            <Button
              type='button'
              size='sm'
              ref={reopenRef}
              onClick={() => {
                restoreFocus.current = true;
                setWindowOpen(true);
                onStatus?.('Transfers window reopened with retained queue.');
              }}
            >
              Reopen Transfers
            </Button>
          </div>
        )}
      </div>

      <div
        className='pg-sr-only'
        role='status'
        aria-live='polite'
        aria-atomic='true'
      >
        {liveMessage}
      </div>
    </div>
  );
}
