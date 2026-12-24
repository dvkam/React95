import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Frame,
  MenuList,
  MenuListItem,
  Separator,
  TextInput,
  TreeLeaf,
  TreeView,
  Window,
  WindowContent,
  WindowHeader
} from 'react95';
import {
  FEATURED_THEME_KEYS,
  Theme,
  THEME_ENTRIES,
  ThemeKey
} from '../themes';
import {
  AlertKind,
  DrawerState,
  ModalConfig,
  TrayAlert,
  ViewId,
  WorkbenchComponentId
} from '../types';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useDialogFocusTrap(
  open: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
  initialFocusRef?: React.RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const container = containerRef.current;

    const rafId = requestAnimationFrame(() => {
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
        return;
      }
      const first = container?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      first?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !container) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter(el => el.offsetParent !== null);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!active || active === first || !container.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !container.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKeyDown, true);
      previousFocus?.focus?.();
    };
  }, [open, containerRef, initialFocusRef]);
}

type CommandItem = {
  id: string;
  label: string;
  group: string;
  hint?: string;
  run: () => void;
};

export function CommandPalette({
  open,
  initialQuery,
  onClose,
  onNavigate,
  onSelectComponent,
  onSelectTheme,
  onFireAlert
}: {
  open: boolean;
  initialQuery: string;
  onClose: () => void;
  onNavigate: (view: ViewId) => void;
  onSelectComponent: (comp: WorkbenchComponentId) => void;
  onSelectTheme: (key: ThemeKey) => void;
  onFireAlert: (kind: AlertKind) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(open, dialogRef, inputRef);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setActiveIndex(0);
    }
  }, [open, initialQuery]);

  const commands = useMemo<CommandItem[]>(() => {
    const navCommands: CommandItem[] = [
      {
        id: 'nav-workbench',
        label: 'Open Component workbench',
        group: 'Views',
        run: () => onNavigate('workbench')
      },
      {
        id: 'nav-examples',
        label: 'Open Working examples',
        group: 'Views',
        run: () => onNavigate('examples')
      },
      {
        id: 'nav-catalog',
        label: 'Open Component catalog',
        group: 'Views',
        run: () => onNavigate('catalog')
      },
      {
        id: 'nav-themes',
        label: 'Open Theme studio',
        group: 'Views',
        run: () => onNavigate('themes')
      },
      {
        id: 'nav-docs',
        label: 'Open Docs and setup',
        group: 'Views',
        run: () => onNavigate('docs')
      }
    ];

    const compCommands: CommandItem[] = [
      ['button', 'Button'],
      ['textInput', 'TextInput'],
      ['select', 'Select'],
      ['progressBar', 'ProgressBar'],
      ['tabs', 'Tabs'],
      ['choice', 'Checkbox and Radio']
    ].map(([id, name]) => ({
      id: `comp-${id}`,
      label: `Inspect ${name} in workbench`,
      group: 'Components',
      run: () => {
        onSelectComponent(id as WorkbenchComponentId);
        onNavigate('workbench');
      }
    }));

    const themeCommands: CommandItem[] = THEME_ENTRIES.filter(t =>
      FEATURED_THEME_KEYS.includes(t.key)
    ).map(entry => ({
      id: `theme-${entry.key}`,
      label: `Switch theme to ${entry.label}`,
      group: 'Themes',
      hint: entry.category,
      run: () => onSelectTheme(entry.key)
    }));

    const actionCommands: CommandItem[] = [
      {
        id: 'act-alert',
        label: 'Send test tray alert',
        group: 'Actions',
        run: () => onFireAlert('success')
      }
    ];

    return [...navCommands, ...compCommands, ...themeCommands, ...actionCommands];
  }, [onNavigate, onSelectComponent, onSelectTheme, onFireAlert]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      item =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint && item.hint.toLowerCase().includes(q))
    );
  }, [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const runItem = (item: CommandItem | undefined) => {
    if (!item) return;
    item.run();
    onClose();
  };

  return (
    <div
      ref={dialogRef}
      className='pg-backdrop'
      role='dialog'
      aria-modal='true'
      aria-labelledby='pg-cmdk-title'
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Window className='pg-cmdk-window'>
        <WindowHeader className='pg-window-header'>
          <span id='pg-cmdk-title'>Run / Command</span>
          <Button
            size='sm'
            square
            aria-label='Close command palette'
            onClick={onClose}
          >
            x
          </Button>
        </WindowHeader>
        <WindowContent style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <TextInput
            ref={inputRef}
            fullWidth
            value={query}
            placeholder='Type a view, component, or theme...'
            aria-label='Filter commands'
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex(i =>
                  filtered.length === 0 ? 0 : (i + 1) % filtered.length
                );
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex(i =>
                  filtered.length === 0
                    ? 0
                    : (i - 1 + filtered.length) % filtered.length
                );
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runItem(filtered[activeIndex]);
              }
            }}
          />
          <Frame
            variant='field'
            style={{ maxHeight: 260, overflowY: 'auto', padding: 4 }}
          >
            {filtered.length === 0 ? (
              <div style={{ padding: 10, fontSize: 13 }}>
                No matching commands.
              </div>
            ) : (
              <MenuList fullWidth shadow={false} style={{ border: 0 }}>
                {filtered.map((item, idx) => (
                  <MenuListItem
                    key={item.id}
                    size='sm'
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      fontWeight: idx === activeIndex ? 700 : 400
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => runItem(item)}
                  >
                    <span>{item.label}</span>
                    <span style={{ opacity: 0.75, fontSize: 11 }}>
                      {item.hint || item.group}
                    </span>
                  </MenuListItem>
                ))}
              </MenuList>
            )}
          </Frame>
          <Frame variant='status' style={{ padding: '4px 8px', fontSize: 12 }}>
            <span className='pg-tabular'>
              {filtered.length}{' '}
              {filtered.length === 1 ? 'command' : 'commands'}. Use Up, Down,
              Enter, or Escape.
            </span>
          </Frame>
        </WindowContent>
      </Window>
    </div>
  );
}

export function ModalDialog({
  modal,
  onClose,
  onConfirm
}: {
  modal: ModalConfig | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(Boolean(modal), dialogRef);

  useEffect(() => {
    if (!modal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modal.kind === 'modal') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, onClose]);

  if (!modal) return null;

  return (
    <div
      ref={dialogRef}
      className='pg-backdrop'
      role={modal.kind === 'alert' ? 'alertdialog' : 'dialog'}
      aria-modal='true'
      aria-labelledby='pg-modal-title'
      onClick={e => {
        if (e.target === e.currentTarget && modal.kind === 'modal') {
          onClose();
        }
      }}
    >
      <Window className='pg-modal-window'>
        <WindowHeader className='pg-window-header'>
          <span id='pg-modal-title'>{modal.title}</span>
          {modal.kind === 'modal' && (
            <Button size='sm' square aria-label='Close dialog' onClick={onClose}>
              x
            </Button>
          )}
        </WindowHeader>
        <WindowContent style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>
              {modal.heading}
            </div>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45 }}>
              {modal.body}
            </p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={onClose}>Cancel</Button>
            <Button primary onClick={onConfirm}>
              {modal.confirmLabel}
            </Button>
          </div>
        </WindowContent>
      </Window>
    </div>
  );
}

export function EdgeDrawer({
  drawer,
  themeKey,
  theme,
  navTree,
  activeView,
  onClose,
  onSelectNav,
  onOpenInspector,
  onFireAlert
}: {
  drawer: DrawerState;
  themeKey: ThemeKey;
  theme: Theme;
  navTree: TreeLeaf<string>[];
  activeView: ViewId;
  onClose: () => void;
  onSelectNav: (id: string) => void;
  onOpenInspector: () => void;
  onFireAlert: (kind: AlertKind) => void;
}) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const [expandedBranches, setExpandedBranches] = useState<string[]>([
    'group-views',
    'group-components'
  ]);

  useDialogFocusTrap(drawer.open, drawerRef);

  useEffect(() => {
    if (!drawer.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawer.open, onClose]);

  if (!drawer.open) return null;

  const side = drawer.mode === 'mobile-nav' ? 'left' : 'right';
  const branchIds = new Set(navTree.map(branch => branch.id));
  const tokenKeys: Array<keyof Theme> = [
    'desktopBackground',
    'material',
    'materialText',
    'canvas',
    'canvasText',
    'headerBackground',
    'headerText',
    'hoverBackground',
    'progress',
    'tooltip'
  ];

  return (
    <div
      ref={drawerRef}
      className='pg-drawer-backdrop'
      data-side={side}
      role='dialog'
      aria-modal='true'
      aria-labelledby='pg-drawer-title'
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <Window className='pg-drawer-panel'>
        <WindowHeader className='pg-window-header'>
          <span id='pg-drawer-title'>
            {drawer.mode === 'mobile-nav'
              ? 'Playground navigation'
              : drawer.focusComponent
              ? `Inspect ${drawer.focusComponent}`
              : 'Theme token inspector'}
          </span>
          <Button size='sm' square aria-label='Close drawer' onClick={onClose}>
            x
          </Button>
        </WindowHeader>
        <WindowContent
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          {drawer.mode === 'mobile-nav' ? (
            <>
              <Frame
                variant='field'
                style={{ padding: 8, flex: 1, overflowY: 'auto' }}
              >
                <TreeView
                  tree={navTree}
                  expanded={expandedBranches}
                  selected={activeView}
                  onNodeToggle={(_e, ids) => setExpandedBranches(ids)}
                  onNodeSelect={(_e, id) => {
                    if (branchIds.has(id)) return;
                    onSelectNav(id);
                    onClose();
                  }}
                />
              </Frame>
              <Button fullWidth onClick={onOpenInspector}>
                Open token inspector
              </Button>
            </>
          ) : (
            <>
              <Frame variant='status' style={{ padding: '6px 8px', fontSize: 12 }}>
                Active theme: <strong>{themeKey}</strong>
              </Frame>
              <Frame variant='field' style={{ padding: 8 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {tokenKeys.map(token => (
                    <div
                      key={token}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        fontSize: 12
                      }}
                    >
                      <span>{token}</span>
                      <span
                        className='pg-tabular'
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        <span
                          aria-hidden='true'
                          style={{
                            width: 14,
                            height: 14,
                            flexShrink: 0,
                            background: theme[token],
                            border: '1px solid #000'
                          }}
                        />
                        {theme[token]}
                      </span>
                    </div>
                  ))}
                </div>
              </Frame>
              <Button primary fullWidth onClick={() => onFireAlert('info')}>
                Send test tray alert
              </Button>
            </>
          )}
        </WindowContent>
      </Window>
    </div>
  );
}

export function StartMenuPopover({
  open,
  onClose,
  onNavigate,
  onOpenCmdk,
  onFireAlert
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: ViewId) => void;
  onOpenCmdk: () => void;
  onFireAlert: (kind: AlertKind) => void;
}) {
  if (!open) return null;

  const choose = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <div className='pg-start-popover'>
      <MenuList style={{ minWidth: 210 }}>
        <MenuListItem onClick={() => choose(() => onNavigate('workbench'))}>
          Component workbench
        </MenuListItem>
        <MenuListItem onClick={() => choose(() => onNavigate('examples'))}>
          Working examples
        </MenuListItem>
        <MenuListItem onClick={() => choose(() => onNavigate('catalog'))}>
          Component catalog
        </MenuListItem>
        <MenuListItem onClick={() => choose(() => onNavigate('themes'))}>
          Theme studio
        </MenuListItem>
        <MenuListItem onClick={() => choose(() => onNavigate('docs'))}>
          Docs and setup
        </MenuListItem>
        <Separator />
        <MenuListItem onClick={() => choose(onOpenCmdk)}>
          Run / Command (Ctrl+K)
        </MenuListItem>
        <MenuListItem onClick={() => choose(() => onFireAlert('success'))}>
          Send tray alert
        </MenuListItem>
      </MenuList>
    </div>
  );
}

export function TrayAlertStack({
  alerts,
  onDismiss
}: {
  alerts: TrayAlert[];
  onDismiss: (id: number) => void;
}) {
  const dragStart = useRef<{ id: number; x: number; y: number; t: number } | null>(
    null
  );

  if (alerts.length === 0) return null;

  return (
    <div
      className='pg-toast-stack'
      aria-live='polite'
      aria-label='Tray alerts'
    >
      {alerts.map(alert => (
        <div
          key={alert.id}
          className='pg-toast-item'
          data-closing={alert.closing ? 'true' : 'false'}
          onPointerDown={e => {
            dragStart.current = {
              id: alert.id,
              x: e.clientX,
              y: e.clientY,
              t: performance.now()
            };
          }}
          onPointerUp={e => {
            const start = dragStart.current;
            dragStart.current = null;
            if (!start || start.id !== alert.id) return;
            const dx = e.clientX - start.x;
            const dy = e.clientY - start.y;
            const dt = Math.max(1, performance.now() - start.t);
            const velocity = Math.max(dx, dy) / dt;
            if (dx > 72 || dy > 72 || velocity > 0.11) {
              onDismiss(alert.id);
            }
          }}
        >
          <Window style={{ width: '100%' }}>
            <WindowHeader className='pg-window-header'>
              <span>{alert.title}</span>
              <Button
                size='sm'
                square
                aria-label='Dismiss alert'
                onClick={() => onDismiss(alert.id)}
              >
                x
              </Button>
            </WindowHeader>
            <WindowContent style={{ padding: '8px 10px', fontSize: 13 }}>
              {alert.body}
            </WindowContent>
          </Window>
        </div>
      ))}
    </div>
  );
}
