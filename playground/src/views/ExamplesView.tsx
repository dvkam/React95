import {
  Button,
  ColorInput,
  Counter,
  Frame,
  GroupBox,
  Hourglass,
  Monitor,
  Tooltip
} from 'kit95';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import {
  type CommandItem,
  type CommandPage,
  CommandPaletteDialog
} from '../components/CommandPalette';
import { KeyboardMenu, type KeyboardMenuEntry } from '../components/Overlays';
import { ShareAccessStudy } from '../components/ShareAccessStudy';
import { SyncConflictsStudy } from '../components/SyncConflictsStudy';
import { TransferDesk } from '../components/TransferDesk';
import type { Theme, ThemeKey } from '../themes';
import type {
  AlertKind,
  ExampleId,
  ModalConfig,
  PlaygroundStatus
} from '../types';

const WORKSPACE_DEMO_PAGES: CommandPage[] = [
  {
    id: 'utilities',
    title: 'System utilities',
    pathSegment: 'Utilities',
    placeholder: 'Filter system utilities...'
  }
];

export function ExamplesView({
  theme,
  themeKey,
  onSelectTheme,
  onOpenCmdk,
  onFireAlert,
  onOpenModal,
  onOpenInspector,
  onStatus,
  overlayActive,
  example,
  onExampleFocused
}: {
  example: ExampleId | null;
  onExampleFocused: (id: null) => void;
  theme: Theme;
  themeKey: ThemeKey;
  onSelectTheme: (key: ThemeKey) => void;
  onOpenCmdk: (initialQuery?: string, initialPageId?: string) => void;
  onFireAlert: (kind: AlertKind) => void;
  onOpenModal: (config: ModalConfig) => void;
  onOpenInspector: () => void;
  onStatus: React.Dispatch<React.SetStateAction<PlaygroundStatus>>;
  overlayActive: boolean;
}) {
  const sync = useRef<HTMLFieldSetElement>(null);
  const share = useRef<HTMLFieldSetElement>(null);
  // The examples may load after the catalog row has left the DOM.
  useEffect(() => {
    if (!example || overlayActive) return;
    const frame = requestAnimationFrame(() => {
      const fieldset = example === 'sync' ? sync.current : share.current;
      fieldset?.focus({ preventScroll: true });
      if (typeof fieldset?.scrollIntoView === 'function')
        fieldset.scrollIntoView({ block: 'start' });
      onExampleFocused(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [example, overlayActive, onExampleFocused]);

  const [counterValue, setCounterValue] = useState(42);
  const [monitorColor, setMonitorColor] = useState('#008080');
  const [splitPct, setSplitPct] = useState(44);
  const [ctxPos, setCtxPos] = useState<{ x: number; y: number } | null>(null);
  const [demoLastCommand, setDemoLastCommand] = useState(
    'Select a command or type to filter with fuzzy matching.'
  );
  const [demoRecentIds, setDemoRecentIds] = useState<string[]>([]);
  const splitRef = useRef<HTMLDivElement | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const workspaceDemoCommands = useMemo<CommandItem[]>(
    () => [
      {
        id: 'demo-autoexec',
        label: 'Open AUTOEXEC.BAT',
        group: 'Files',
        description: 'Startup batch configuration file',
        shortcut: 'Alt+Shift+A',
        keywords: ['boot', 'config', 'dos', 'startup'],
        run: () => {
          setDemoLastCommand('Opened AUTOEXEC.BAT in read-only buffer.');
          onStatus('Embedded palette ran: Open AUTOEXEC.BAT.');
        }
      },
      {
        id: 'demo-winini',
        label: 'Open WIN.INI',
        group: 'Files',
        description: 'Windows desktop settings',
        shortcut: 'Alt+Shift+W',
        keywords: ['settings', 'ini', 'desktop'],
        run: () => {
          setDemoLastCommand('Opened WIN.INI.');
          onStatus('Embedded palette ran: Open WIN.INI.');
        }
      },
      {
        id: 'demo-utilities-dir',
        label: 'Open System utilities',
        group: 'Directories',
        hint: '3 tools',
        keywords: ['tools', 'disk', 'defrag', 'scandisk'],
        targetPageId: 'utilities'
      },
      {
        id: 'demo-inspect',
        label: 'Inspect active theme tokens',
        group: 'Actions',
        hint: 'Drawer',
        keywords: ['css', 'colors', 'tokens'],
        run: () => {
          setDemoLastCommand('Opened Theme token inspector drawer.');
          onOpenInspector();
        }
      },
      {
        id: 'demo-defrag',
        label: 'Defragment drive C:',
        group: 'Disk tools',
        rootGroup: 'System utilities',
        pageId: 'utilities',
        showOnRoot: false,
        description: 'Reorder contiguous blocks on volume C:',
        keywords: ['disk', 'drive', 'storage'],
        run: () => {
          setDemoLastCommand('Queued Disk Defragmenter for drive C:.');
          onStatus('Embedded palette ran: Defragment drive C:.');
        }
      },
      {
        id: 'demo-scandisk',
        label: 'Run ScanDisk surface check',
        group: 'Disk tools',
        rootGroup: 'System utilities',
        pageId: 'utilities',
        showOnRoot: false,
        description: 'Verify file allocation table entries',
        keywords: ['check', 'verify', 'fat'],
        run: () => {
          setDemoLastCommand('ScanDisk found 0 file allocation errors.');
          onStatus('Embedded palette ran: Run ScanDisk surface check.');
        }
      },
      {
        id: 'demo-alert',
        label: 'Send diagnostic tray alert',
        group: 'Diagnostics',
        rootGroup: 'System utilities',
        pageId: 'utilities',
        showOnRoot: false,
        keywords: ['toast', 'notice', 'alert'],
        run: () => {
          setDemoLastCommand('Dispatched diagnostic tray alert.');
          onFireAlert('success');
        }
      }
    ],
    [onFireAlert, onOpenInspector, onStatus]
  );

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  const ctxItems = useMemo<KeyboardMenuEntry[]>(
    () => [
      {
        id: 'inspect',
        label: 'Inspect theme tokens',
        transfersFocus: true,
        onSelect: () => onOpenInspector()
      },
      {
        id: 'alert',
        label: 'Send tray alert',
        onSelect: () => onFireAlert('info')
      },
      { id: 'sep-1', separator: true },
      {
        id: 'close',
        label: 'Close menu',
        onSelect: () => onStatus('Context menu dismissed.')
      }
    ],
    [onOpenInspector, onFireAlert, onStatus]
  );

  const handleSplitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragCleanupRef.current?.();

    const target = e.currentTarget;
    const pointerId = e.pointerId;
    try {
      target.setPointerCapture(pointerId);
    } catch {
      // Ignore if synthetic event has no active pointer
    }

    const updateFromClientX = (clientX: number) => {
      const container = splitRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const raw = ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(20, Math.min(80, Math.round(raw)));
      setSplitPct(clamped);
    };
    updateFromClientX(e.clientX);

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      target.removeEventListener('lostpointercapture', onLostCapture);
      try {
        if (target.hasPointerCapture(pointerId)) {
          target.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release errors on detached elements
      }
      if (dragCleanupRef.current === cleanup) {
        dragCleanupRef.current = null;
      }
    };

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      updateFromClientX(ev.clientX);
    };

    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      cleanup();
    };

    const onLostCapture = () => {
      cleanup();
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    target.addEventListener('lostpointercapture', onLostCapture);
  };

  return (
    <>
      <GroupBox label='Transfer Desk (FileDropField and TransferQueue)'>
        <p style={{ margin: '0 0 10px 0', fontSize: 13 }}>
          Drop or browse PNG/PDF files up to 10 MB, inspect mixed rejections,
          and retry a failed upload without losing completed files. Switch study
          widths (320, 390, 760 px) and fixture themes to verify layout and
          contrast.
        </p>
        <TransferDesk
          theme={theme}
          themeKey={themeKey}
          onSelectTheme={onSelectTheme}
          onStatus={onStatus}
        />
      </GroupBox>

      <GroupBox
        ref={sync}
        tabIndex={-1}
        label='Sync conflicts with FilterBar and VersionCompare'
      >
        <p style={{ margin: '0 0 10px 0', fontSize: 13 }}>
          Filter conflicting files, compare image or document revisions without
          dragging, review exact replacements, and recover safely when a shared
          copy changes before commit.
        </p>
        <SyncConflictsStudy theme={theme} onStatus={onStatus} />
      </GroupBox>
      <div className='pg-grid-2'>
        <GroupBox label='Command palette (0ms open)'>
          <p style={{ margin: '0 0 10px 0', fontSize: 13 }}>
            Press <kbd className='pg-kbd'>Ctrl+K</kbd> or pick a starting view.
            Supports fuzzy search, grouped results, recent history, and nested
            pages with <kbd className='pg-kbd'>Backspace</kbd> navigation.
          </p>
          <div className='pg-segmented'>
            <Button primary onClick={() => onOpenCmdk('')}>
              Open Run / Command
            </Button>
            <Button onClick={() => onOpenCmdk('', 'themes')}>
              Browse 59 themes
            </Button>
            <Button onClick={() => onOpenCmdk('', 'components')}>
              Browse 18 components
            </Button>
            <Button onClick={() => onOpenCmdk('theme')}>Jump to themes</Button>
          </div>
        </GroupBox>

        <GroupBox label='Tray alerts (swipe to dismiss)'>
          <p style={{ margin: '0 0 10px 0', fontSize: 13 }}>
            Alerts enter and exit along the bottom axis in 320ms. Drag right or
            down past 72px to dismiss.
          </p>
          <div className='pg-segmented'>
            <Button onClick={() => onFireAlert('info')}>Info alert</Button>
            <Button onClick={() => onFireAlert('success')}>
              Success alert
            </Button>
            <Button onClick={() => onFireAlert('warning')}>
              Warning alert
            </Button>
            <Button onClick={() => onFireAlert('error')}>Error alert</Button>
          </div>
        </GroupBox>

        <GroupBox label='Modal dialog and alert dialog'>
          <p style={{ margin: '0 0 10px 0', fontSize: 13 }}>
            Dialogs open from scale(0.96) in 200ms. Alert dialogs require an
            explicit button choice.
          </p>
          <div className='pg-segmented'>
            <Button
              onClick={() =>
                onOpenModal({
                  kind: 'modal',
                  title: 'Theme export',
                  heading: 'Copy active theme import',
                  body: 'Import kit95/themes/<name>.css to apply a built-in theme.',
                  confirmLabel: 'Done'
                })
              }
            >
              Open modal dialog
            </Button>
            <Button
              onClick={() =>
                onOpenModal({
                  kind: 'alert',
                  title: 'Confirm reset',
                  heading: 'Reset playground state?',
                  body: 'Alert dialogs block backdrop clicks and Escape until you choose Cancel or Confirm.',
                  confirmLabel: 'Confirm'
                })
              }
            >
              Open alert dialog
            </Button>
          </div>
        </GroupBox>

        <GroupBox label='Edge drawer and context menu'>
          <p style={{ margin: '0 0 10px 0', fontSize: 13 }}>
            Right-click the pad below for a Kit95 MenuList context menu, or open
            the token inspector drawer.
          </p>
          <div
            style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              alignItems: 'center'
            }}
          >
            <Button onClick={onOpenInspector}>Open edge drawer</Button>
            <Frame
              variant='field'
              tabIndex={0}
              style={{
                padding: '6px 10px',
                fontSize: 12,
                cursor: 'context-menu'
              }}
              onContextMenu={e => {
                e.preventDefault();
                setCtxPos({ x: e.clientX, y: e.clientY });
              }}
              onKeyDown={e => {
                if (e.shiftKey && e.key === 'F10') {
                  e.preventDefault();
                  const rect = e.currentTarget.getBoundingClientRect();
                  setCtxPos({ x: rect.left + 12, y: rect.bottom + 4 });
                }
              }}
            >
              Right-click here (or Shift+F10)
            </Frame>
          </div>
        </GroupBox>

        <GroupBox label='Counter, Hourglass, and Tooltip'>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap'
            }}
          >
            <Counter value={counterValue} minLength={3} size='md' />
            <div className='pg-segmented'>
              <Button
                size='sm'
                onClick={() => setCounterValue(v => Math.max(0, v - 1))}
              >
                -1
              </Button>
              <Button size='sm' onClick={() => setCounterValue(v => v + 1)}>
                +1
              </Button>
            </div>
            <Tooltip text='Hourglass busy indicator' position='top'>
              <Hourglass size={28} />
            </Tooltip>
          </div>
        </GroupBox>

        <GroupBox label='Monitor and ColorInput'>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              flexWrap: 'wrap'
            }}
          >
            <Monitor backgroundStyles={{ background: monitorColor }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12 }}>Screen background</span>
              <ColorInput
                value={monitorColor}
                onChange={e => setMonitorColor(e.target.value)}
              />
            </div>
          </div>
        </GroupBox>
      </div>

      <GroupBox
        ref={share}
        tabIndex={-1}
        label='Share access with TokenField and PresenceGroup'
      >
        <p style={{ margin: '0 0 10px 0', fontSize: 13 }}>
          Separates live presence from authoritative access permissions. Test
          directory disambiguation, stale response races, IME composition,
          partial invitation recovery, and roster disconnect/shrink behavior.
        </p>
        <ShareAccessStudy onStatus={onStatus} overlayActive={overlayActive} />
      </GroupBox>

      <GroupBox label='Embedded command palette (custom commands and nested pages)'>
        <p style={{ margin: '0 0 10px 0', fontSize: 13 }}>
          Try typing a subsequence like <code>dfrg</code> or open System
          utilities to test nested paths, match highlights, and recent history.
        </p>
        <CommandPaletteDialog
          open
          isActive={false}
          embedded
          theme={theme}
          title='Workspace Command'
          placeholder='Filter files, utilities, or dfrg...'
          inputAriaLabel='Filter workspace commands'
          listboxAriaLabel='Workspace commands'
          pages={WORKSPACE_DEMO_PAGES}
          commands={workspaceDemoCommands}
          recentIds={demoRecentIds}
          onClearRecent={() => setDemoRecentIds([])}
          onClose={() => {}}
          onExecute={item => {
            setDemoRecentIds(prev =>
              [item.id, ...prev.filter(id => id !== item.id)].slice(0, 4)
            );
          }}
        />
        <Frame
          variant='status'
          style={{
            display: 'block',
            marginTop: 8,
            padding: '4px 8px',
            fontSize: 12
          }}
        >
          {demoLastCommand}
        </Frame>
      </GroupBox>

      <GroupBox label='Resizable split pane (pointer capture and arrow keys)'>
        <div className='pg-split' ref={splitRef}>
          <div className='pg-split-pane' style={{ flex: `0 0 ${splitPct}%` }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Left pane</div>
            <div style={{ fontSize: 12, lineHeight: 1.45 }}>
              Drag the divider or focus it and press Left or Right arrow keys.
            </div>
          </div>
          <div
            className='pg-split-handle'
            role='slider'
            aria-orientation='vertical'
            aria-label='Resize panes'
            aria-valuenow={splitPct}
            aria-valuemin={20}
            aria-valuemax={80}
            tabIndex={0}
            onPointerDown={handleSplitPointerDown}
            onKeyDown={e => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setSplitPct(p => Math.max(20, p - 4));
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setSplitPct(p => Math.min(80, p + 4));
              }
            }}
          >
            <span aria-hidden='true'>|</span>
          </div>
          <div className='pg-split-pane' style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Right pane</div>
            <div className='pg-tabular' style={{ fontSize: 12 }}>
              Left pane width: <strong>{splitPct}%</strong>
            </div>
          </div>
        </div>
      </GroupBox>

      <KeyboardMenu
        open={Boolean(ctxPos)}
        isActive={Boolean(ctxPos) && !overlayActive}
        ariaLabel='Example context menu'
        items={ctxItems}
        onClose={() => setCtxPos(null)}
        position={
          ctxPos
            ? {
                left: Math.min(ctxPos.x, window.innerWidth - 190),
                top: Math.min(ctxPos.y, window.innerHeight - 160)
              }
            : undefined
        }
      />
    </>
  );
}
