import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { Button, Frame, Window, WindowHeader } from 'react95';

import type { Theme, ThemeKey } from '../themes';
import type { PlaygroundStatus } from '../types';
import { FileDropField } from './FileDropField';
import {
  applyTransferEvent,
  cancelTransferItem,
  coalesceBatchAnnouncement,
  createInitialTransferItems,
  DEFAULT_ACCEPT,
  DEFAULT_MAX_BYTES,
  enqueueTransferFiles,
  type FilePickResult,
  type FileRejection,
  getBatchSummary,
  getTransferThemeTokens,
  removeTransferItem,
  retryTransferItem,
  startTransferAttempt,
  type TransferAction,
  type TransferAttemptEvent,
  type TransferItem,
  validateFiles
} from './transferCore';
import { TransferQueue } from './TransferQueue';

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
  const [items, setItems] = useState<TransferItem[]>(() =>
    createInitialTransferItems()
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
  const timersRef = useRef<Set<number>>(new Set());
  const nextIdRef = useRef(1);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const pendingOutcomesRef = useRef<
    Array<{ name: string; outcome: 'uploaded' | 'failed' }>
  >([]);
  const coalesceTimerRef = useRef<number | null>(null);

  const folder = SHARED_FOLDERS[folderIndex] ?? SHARED_FOLDERS[0];
  const tokens = useMemo(() => getTransferThemeTokens(theme), [theme]);
  const summary = useMemo(() => getBatchSummary(items), [items]);

  const announce = useCallback((message: string) => {
    if (!message) return;
    setLiveMessage('');
    requestAnimationFrame(() => {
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
    pendingOutcomesRef.current = [];
  }, []);

  useEffect(() => clearAllTimers, [clearAllTimers]);

  const scheduleTimer = useCallback((fn: () => void, delay: number) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, delay);
    timersRef.current.add(id);
    return id;
  }, []);

  const queueOutcomeAnnouncement = useCallback(
    (name: string, outcome: 'uploaded' | 'failed') => {
      pendingOutcomesRef.current.push({ name, outcome });
      if (coalesceTimerRef.current !== null) {
        window.clearTimeout(coalesceTimerRef.current);
      }
      coalesceTimerRef.current = window.setTimeout(() => {
        coalesceTimerRef.current = null;
        const batch = pendingOutcomesRef.current.splice(0);
        const latestSummary = getBatchSummary(itemsRef.current);
        const message = coalesceBatchAnnouncement(batch, latestSummary);
        announce(message);
      }, 80);
    },
    [announce]
  );

  const dispatchEvent = useCallback(
    (event: TransferAttemptEvent, itemName: string) => {
      const result = applyTransferEvent(itemsRef.current, event);
      if (!result.applied) return;
      itemsRef.current = result.items;
      setItems(result.items);
      if (event.type === 'complete' || event.type === 'failed') {
        const outcome = event.type === 'complete' ? 'uploaded' : 'failed';
        queueOutcomeAnnouncement(itemName, outcome);
        onStatus?.(current =>
          typeof current !== 'string' &&
          current.kind === 'retry' &&
          current.id === event.id &&
          current.attemptId === event.attemptId
            ? { kind: 'outcome', text: `${itemName} ${outcome}.` }
            : current
        );
      }
    },
    [onStatus, queueOutcomeAnnouncement]
  );

  const runSimulatedTransport = useCallback(
    (
      item: TransferItem,
      mode: FailureMode,
      options?: { injectStaleFailureForAttempt?: number }
    ) => {
      const total = item.total ?? item.size ?? 4_000_000;
      const attemptId = item.attemptId;
      const targetFolder = SHARED_FOLDERS[folderIndex] ?? SHARED_FOLDERS[0];

      if (options?.injectStaleFailureForAttempt !== undefined) {
        const staleAttempt = options.injectStaleFailureForAttempt;
        scheduleTimer(() => {
          dispatchEvent(
            {
              type: 'failed',
              id: item.id,
              attemptId: staleAttempt,
              error: 'Stale timeout from previous attempt.'
            },
            item.name
          );
        }, stepDelayMs * 4);
      }

      if (mode === 'offline') {
        scheduleTimer(() => {
          dispatchEvent(
            {
              type: 'progress',
              id: item.id,
              attemptId,
              sent: Math.round(total * 0.38),
              total
            },
            item.name
          );
        }, stepDelayMs);
        scheduleTimer(() => {
          dispatchEvent(
            {
              type: 'failed',
              id: item.id,
              attemptId,
              sent: Math.round(total * 0.38),
              error: 'Connection lost. Check your connection.'
            },
            item.name
          );
        }, stepDelayMs * 2);
        return;
      }

      scheduleTimer(() => {
        dispatchEvent(
          {
            type: 'progress',
            id: item.id,
            attemptId,
            sent: Math.round(total * 0.35),
            total
          },
          item.name
        );
      }, stepDelayMs);

      scheduleTimer(() => {
        dispatchEvent(
          {
            type: 'progress',
            id: item.id,
            attemptId,
            sent: Math.round(total * 0.78),
            total
          },
          item.name
        );
      }, stepDelayMs * 2);

      scheduleTimer(() => {
        dispatchEvent(
          {
            type: 'processing',
            id: item.id,
            attemptId,
            total
          },
          item.name
        );
      }, stepDelayMs * 3);

      scheduleTimer(() => {
        if (mode === 'verify') {
          dispatchEvent(
            {
              type: 'failed',
              id: item.id,
              attemptId,
              sent: total,
              error: 'Verification failed. Checksum mismatch on server.'
            },
            item.name
          );
        } else {
          dispatchEvent(
            {
              type: 'complete',
              id: item.id,
              attemptId,
              destinationLabel: `${targetFolder} / ${item.name}`
            },
            item.name
          );
        }
      }, stepDelayMs * 4);
    },
    [dispatchEvent, folderIndex, scheduleTimer, stepDelayMs]
  );

  const handlePick = useCallback(
    (result: FilePickResult) => {
      if (result.rejected.length > 0) {
        setRejections(prev => [...prev, ...result.rejected]);
      }

      if (result.accepted.length > 0) {
        const enqueued = enqueueTransferFiles(
          itemsRef.current,
          result.accepted,
          () => {
            nextIdRef.current += 1;
            return `tx-added-${nextIdRef.current}`;
          }
        );
        let working = enqueued.items;
        const startedItems: TransferItem[] = [];
        for (const added of enqueued.added) {
          const res = startTransferAttempt(working, added.id);
          working = res.items;
          if (res.started) startedItems.push(res.started);
        }
        itemsRef.current = working;
        setItems(working);

        for (const started of startedItems) {
          runSimulatedTransport(started, failureMode);
        }
      }

      if (result.summary) {
        announce(result.summary);
        onStatus?.(`Transfers: ${result.summary}`);
      }
    },
    [announce, failureMode, onStatus, runSimulatedTransport]
  );

  const handleAction = useCallback(
    (id: string, action: TransferAction) => {
      if (action === 'retry') {
        const current = itemsRef.current.find(item => item.id === id);
        if (!current || current.phase !== 'failed') return;
        const previousAttemptId = current.attemptId;

        const res = retryTransferItem(itemsRef.current, id);
        if (!res.retried) return;
        itemsRef.current = res.items;
        setItems(res.items);

        const retryMode: FailureMode =
          failureMode === 'offline' ? 'none' : failureMode;
        runSimulatedTransport(res.retried, retryMode, {
          injectStaleFailureForAttempt: previousAttemptId
        });
        onStatus?.({
          kind: 'retry',
          text: `Retrying ${current.name}.`,
          id,
          attemptId: res.retried.attemptId
        });
        return;
      }

      if (action === 'cancel') {
        const current = itemsRef.current.find(item => item.id === id);
        const next = cancelTransferItem(itemsRef.current, id);
        itemsRef.current = next;
        setItems(next);
        if (current) {
          announce(`${current.name} cancelled.`);
          onStatus?.(`Cancelled ${current.name}.`);
        }
        return;
      }

      if (action === 'remove') {
        const current = itemsRef.current.find(item => item.id === id);
        const next = removeTransferItem(itemsRef.current, id);
        itemsRef.current = next;
        setItems(next);
        if (selectedId === id) {
          setSelectedId(null);
        }
        if (current) {
          announce(`${current.name} removed.`);
          onStatus?.(`Removed ${current.name} from queue.`);
        }
        return;
      }

      if (action === 'open') {
        const current = itemsRef.current.find(item => item.id === id);
        if (current) {
          onStatus?.(
            `Opened ${current.destinationLabel ?? `${folder} / ${current.name}`}.`
          );
        }
      }
    },
    [announce, failureMode, folder, onStatus, runSimulatedTransport, selectedId]
  );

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
      existingNames: itemsRef.current.map(item => item.name)
    });
    handlePick(result);
  };

  const handleSimulateFailure = () => {
    const activeItem = itemsRef.current.find(
      item =>
        item.phase === 'sending' ||
        item.phase === 'sending-unknown' ||
        item.phase === 'processing'
    );
    if (activeItem) {
      dispatchEvent(
        {
          type: 'failed',
          id: activeItem.id,
          attemptId: activeItem.attemptId,
          error: 'Connection lost. Check your connection.'
        },
        activeItem.name
      );
      onStatus?.(`Simulated connection failure for ${activeItem.name}.`);
      return;
    }

    const file = createSyntheticFile(
      `diagram-${nextIdRef.current}.png`,
      5_200_000,
      'image/png'
    );
    const enqueued = enqueueTransferFiles(itemsRef.current, [file], () => {
      nextIdRef.current += 1;
      return `tx-fail-${nextIdRef.current}`;
    });
    const added = enqueued.added[0];
    if (!added) return;
    const res = startTransferAttempt(enqueued.items, added.id);
    itemsRef.current = res.items;
    setItems(res.items);
    if (res.started) {
      runSimulatedTransport(res.started, 'offline');
      onStatus?.('Queued synthetic upload that will fail at 38%.');
    }
  };

  const handleReset = () => {
    clearAllTimers();
    const initial = createInitialTransferItems();
    itemsRef.current = initial;
    setItems(initial);
    setRejections([]);
    setSelectedId('tx-map');
    setFolderIndex(0);
    setFailureMode('none');
    setWindowOpen(true);
    announce('Transfer example reset.');
    onStatus?.('Transfer Desk example reset.');
  };

  const cssVars = {
    '--td-shell-bg': tokens.shellBg,
    '--td-shell-fg': tokens.shellFg,
    '--td-well-bg': tokens.wellBg,
    '--td-well-fg': tokens.wellFg,
    '--td-selected-bg': tokens.selectedBg,
    '--td-selected-fg': tokens.selectedFg,
    '--td-selected-focus-outline': tokens.selectedFocusOutline,
    '--td-focus-outline': tokens.focusOutline,
    '--td-progress-fill': tokens.progressFill,
    '--td-progress-border': tokens.progressBorder,
    '--td-progress-track-bg': tokens.progressTrackBg,
    '--td-error-fg': tokens.errorFg,
    '--td-muted-fg': tokens.mutedFg,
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
                onClick={() => {
                  setWindowOpen(false);
                  onStatus?.(
                    'Transfers window hidden. Queue retained in background.'
                  );
                }}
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
                    onStatus?.(`Shared folder changed to ${nextFolder}.`);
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
                browseInputRef={browseInputRef}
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
              />

              <div className='td-footer'>
                <div className='td-status-panes'>
                  <div className='td-status-pane'>{summary.primaryText}</div>
                  <div className='td-status-pane'>{summary.secondaryText}</div>
                </div>
                <Button
                  type='button'
                  className='td-footer-close'
                  onClick={() => {
                    setWindowOpen(false);
                    onStatus?.(
                      'Transfers window hidden. Queue retained in background.'
                    );
                  }}
                >
                  Close
                </Button>
              </div>
            </div>
          </Window>
        ) : (
          <div className='td-closed-banner'>
            <span>
              Transfers hidden — queue retained ({summary.primaryText},{' '}
              {summary.secondaryText}).
            </span>
            <Button
              type='button'
              size='sm'
              onClick={() => {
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
