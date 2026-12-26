import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Frame,
  MenuList,
  MenuListItem,
  Separator,
  TextInput,
  type TreeLeaf,
  TreeView,
  Window,
  WindowContent,
  WindowHeader
} from 'react95';
import {
  getReadableSelectedColors,
  type Theme,
  THEME_ENTRIES,
  type ThemeKey
} from '../themes';
import type {
  AlertKind,
  DrawerState,
  ModalConfig,
  TrayAlert,
  ViewId,
  WorkbenchComponentId
} from '../types';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter(el => {
    if (
      el.hasAttribute('disabled') ||
      el.getAttribute('aria-hidden') === 'true'
    ) {
      return false;
    }
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

export function focusMainFallback() {
  const target =
    document.querySelector<HTMLElement>('.pg-main h1') ||
    document.querySelector<HTMLElement>('.pg-main');
  if (!target) return;
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
  }
  target.focus();
}

function useDialogFocusTrap(
  open: boolean,
  isActive: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
  options?: {
    initialFocusRef?: React.RefObject<HTMLElement | null>;
    focusKey?: string;
  }
) {
  const initialFocusRef = options?.initialFocusRef;
  const focusKey = options?.focusKey ?? 'default';
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  // Capture opener when transitioning closed -> open, and restore when closing
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      wasOpenRef.current = true;
    } else if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      requestAnimationFrame(() => {
        const activeOverlay = document.querySelector<HTMLElement>(
          '[role="dialog"], [role="alertdialog"], [role="menu"]'
        );
        if (activeOverlay && activeOverlay.contains(document.activeElement)) {
          return;
        }
        if (prev && prev.isConnected && prev !== document.body) {
          prev.focus();
        } else {
          focusMainFallback();
        }
      });
    }
  }, [open]);

  // Move focus inside when active or focusKey changes (e.g. mobile-nav -> inspector)
  useEffect(() => {
    if (!open || !isActive) return;
    const rafId = requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;
      if (initialFocusRef?.current && initialFocusRef.current.isConnected) {
        initialFocusRef.current.focus();
        return;
      }
      const focusables = getFocusableElements(container);
      const firstFocusable = focusables[0];
      if (firstFocusable) {
        firstFocusable.focus();
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [open, isActive, focusKey, containerRef, initialFocusRef]);

  // Trap Tab ONLY while this overlay is the active owner
  useEffect(() => {
    if (!open || !isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const container = containerRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) {
        e.preventDefault();
        return;
      }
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
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [open, isActive, containerRef]);
}

export type KeyboardMenuEntry =
  | {
      id: string;
      label: string;
      transfersFocus?: boolean;
      onSelect: () => void;
      separator?: false;
    }
  | {
      id: string;
      separator: true;
    };

export function KeyboardMenu({
  open,
  isActive,
  ariaLabel,
  items,
  onClose,
  position,
  className,
  minWidth = 190
}: {
  open: boolean;
  isActive: boolean;
  ariaLabel: string;
  items: KeyboardMenuEntry[];
  onClose: () => void;
  position?: { left: number; top: number };
  className?: string;
  minWidth?: number;
}) {
  const actionableItems = useMemo(
    () =>
      items.filter(
        (entry): entry is Exclude<KeyboardMenuEntry, { separator: true }> =>
          !entry.separator
      ),
    [items]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const restoreOnCloseRef = useRef(true);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      restoreOnCloseRef.current = true;
      wasOpenRef.current = true;
      setActiveIndex(0);
    } else if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      const shouldRestore = restoreOnCloseRef.current;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (shouldRestore) {
        requestAnimationFrame(() => {
          if (prev && prev.isConnected && prev !== document.body) {
            prev.focus();
          } else {
            focusMainFallback();
          }
        });
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open || !isActive) return;
    const rafId = requestAnimationFrame(() => {
      itemRefs.current[activeIndex]?.focus();
    });
    return () => cancelAnimationFrame(rafId);
  }, [open, isActive, activeIndex]);

  useEffect(() => {
    if (!open || !isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        restoreOnCloseRef.current = true;
        onClose();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex(i =>
          actionableItems.length === 0 ? 0 : (i + 1) % actionableItems.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(i =>
          actionableItems.length === 0
            ? 0
            : (i - 1 + actionableItems.length) % actionableItems.length
        );
      } else if (e.key === 'Home') {
        e.preventDefault();
        setActiveIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setActiveIndex(Math.max(0, actionableItems.length - 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const chosen = actionableItems[activeIndex];
        if (chosen) {
          restoreOnCloseRef.current = !chosen.transfersFocus;
          chosen.onSelect();
          onClose();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [open, isActive, actionableItems, activeIndex, onClose]);

  const actionIndexById = useMemo(() => {
    const map = new Map<string, number>();
    let idx = 0;
    for (const entry of items) {
      if (!entry.separator) {
        map.set(entry.id, idx);
        idx += 1;
      }
    }
    return map;
  }, [items]);

  const backdropRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = backdropRef.current;
    if (!open || !el) return;
    const handleOutside = (e: MouseEvent) => {
      if (e.target === el) {
        restoreOnCloseRef.current = true;
        onClose();
      }
    };
    el.addEventListener('click', handleOutside);
    return () => el.removeEventListener('click', handleOutside);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      style={{ position: 'fixed', inset: 0, zIndex: 40 }}
      onContextMenu={e => {
        e.preventDefault();
        restoreOnCloseRef.current = true;
        onClose();
      }}
    >
      <div
        className={className}
        style={
          position
            ? {
                position: 'fixed',
                left: position.left,
                top: position.top
              }
            : undefined
        }
      >
        <MenuList role='menu' aria-label={ariaLabel} style={{ minWidth }}>
          {items.map(entry => {
            if (entry.separator) {
              return <Separator key={entry.id} />;
            }
            const currentIdx = actionIndexById.get(entry.id) ?? 0;
            const isCurrent = currentIdx === activeIndex;
            return (
              <MenuListItem
                key={entry.id}
                ref={(el: HTMLLIElement | null) => {
                  itemRefs.current[currentIdx] = el;
                }}
                role='menuitem'
                tabIndex={isCurrent ? 0 : -1}
                size='sm'
                onMouseEnter={() => setActiveIndex(currentIdx)}
                onClick={() => {
                  restoreOnCloseRef.current = !entry.transfersFocus;
                  entry.onSelect();
                  onClose();
                }}
              >
                {entry.label}
              </MenuListItem>
            );
          })}
        </MenuList>
      </div>
    </div>
  );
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
  isActive,
  theme,
  initialQuery,
  onClose,
  onNavigate,
  onSelectComponent,
  onSelectTheme,
  onFireAlert
}: {
  open: boolean;
  isActive: boolean;
  theme: Theme;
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
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);

  useDialogFocusTrap(open, isActive, dialogRef, {
    initialFocusRef: inputRef
  });

  const [prevOpen, setPrevOpen] = useState(open);
  if (open && !prevOpen) {
    setPrevOpen(true);
    setQuery(initialQuery);
    setActiveIndex(0);
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  useEffect(() => {
    const el = dialogRef.current;
    if (!open || !el) return;
    const handleBackdropClick = (e: MouseEvent) => {
      if (e.target === el) onClose();
    };
    el.addEventListener('click', handleBackdropClick);
    return () => el.removeEventListener('click', handleBackdropClick);
  }, [open, onClose]);

  // Dialog-level Escape works regardless of whether focus is on input or Close button
  useEffect(() => {
    if (!open || !isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, isActive, onClose]);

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
      label: `Inspect ${name} in Workbench`,
      group: 'Components',
      run: () => {
        onSelectComponent(id as WorkbenchComponentId);
        onNavigate('workbench');
      }
    }));

    const themeCommands: CommandItem[] = THEME_ENTRIES.map(entry => ({
      id: `theme-${entry.key}`,
      label: `Switch theme: ${entry.label}`,
      group: 'Themes',
      hint: entry.category,
      run: () => onSelectTheme(entry.key)
    }));

    const actionCommands: CommandItem[] = [
      {
        id: 'act-alert-info',
        label: 'Send info tray alert',
        group: 'Actions',
        run: () => onFireAlert('info')
      },
      {
        id: 'act-alert-success',
        label: 'Send success tray alert',
        group: 'Actions',
        run: () => onFireAlert('success')
      }
    ];

    return [
      ...navCommands,
      ...compCommands,
      ...actionCommands,
      ...themeCommands
    ];
  }, [onNavigate, onSelectComponent, onSelectTheme, onFireAlert]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands.slice(0, 24);
    return commands
      .filter(
        c =>
          c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [commands, query]);

  const safeActiveIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  useEffect(() => {
    if (!open || filtered.length === 0) return;
    optionRefs.current[safeActiveIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [open, safeActiveIndex, filtered.length]);

  const selectedColors = useMemo(
    () => getReadableSelectedColors(theme),
    [theme]
  );

  if (!open) return null;

  const activeItem = filtered[safeActiveIndex];
  const activeOptionId = activeItem
    ? `pg-cmdk-option-${activeItem.id}`
    : undefined;

  const runItem = (item: CommandItem | undefined) => {
    if (!item) return;
    item.run();
    onClose();
  };

  return (
    <div
      ref={dialogRef}
      className='pg-backdrop'
      data-kind='cmdk'
      role='dialog'
      aria-modal='true'
      aria-labelledby='pg-cmdk-title'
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
        <WindowContent
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            overflow: 'hidden'
          }}
        >
          <TextInput
            ref={inputRef}
            fullWidth
            role='combobox'
            aria-expanded={open}
            aria-controls='pg-cmdk-listbox'
            aria-autocomplete='list'
            aria-activedescendant={activeOptionId}
            value={query}
            placeholder='Type a view, component, or theme...'
            aria-label='Filter commands'
            onChange={e => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') {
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
            style={{
              flex: 1,
              minHeight: 72,
              maxHeight: 260,
              overflowY: 'auto',
              padding: 4
            }}
          >
            {filtered.length === 0 ? (
              <div style={{ padding: 10, fontSize: 13 }}>
                No matching commands.
              </div>
            ) : (
              <div
                id='pg-cmdk-listbox'
                role='listbox'
                aria-label='Available commands'
                style={{ margin: 0, padding: 0 }}
              >
                {filtered.map((item, idx) => {
                  const isSelected = idx === safeActiveIndex;
                  return (
                    <MenuListItem
                      key={item.id}
                      id={`pg-cmdk-option-${item.id}`}
                      ref={(el: HTMLLIElement | null) => {
                        optionRefs.current[idx] = el;
                      }}
                      role='option'
                      aria-selected={isSelected}
                      data-active={isSelected ? 'true' : 'false'}
                      size='sm'
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        fontWeight: isSelected ? 700 : 400,
                        background: isSelected ? selectedColors.bg : undefined,
                        color: isSelected ? selectedColors.fg : undefined
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => runItem(item)}
                    >
                      <span>{item.label}</span>
                      <span
                        style={{
                          opacity: isSelected ? 0.95 : 0.75,
                          fontSize: 11
                        }}
                      >
                        {item.hint || item.group}
                      </span>
                    </MenuListItem>
                  );
                })}
              </div>
            )}
          </Frame>
          <Frame variant='status' style={{ padding: '4px 8px', fontSize: 12 }}>
            <span className='pg-tabular'>
              {filtered.length} {filtered.length === 1 ? 'command' : 'commands'}
              . Use Up, Down, Enter, or Escape.
            </span>
          </Frame>
          <div className='pg-sr-only' aria-live='polite' aria-atomic='true'>
            {activeItem
              ? `${activeItem.label}, ${safeActiveIndex + 1} of ${filtered.length}`
              : 'No matching commands'}
          </div>
        </WindowContent>
      </Window>
    </div>
  );
}

export function ModalDialog({
  modal,
  isActive,
  onClose,
  onConfirm
}: {
  modal: ModalConfig | null;
  isActive: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(Boolean(modal), isActive, dialogRef);

  useEffect(() => {
    if (!modal || !isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modal.kind === 'modal') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [modal, isActive, onClose]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!modal || modal.kind !== 'modal' || !el) return;
    const handleBackdropClick = (e: MouseEvent) => {
      if (e.target === el) onClose();
    };
    el.addEventListener('click', handleBackdropClick);
    return () => el.removeEventListener('click', handleBackdropClick);
  }, [modal, onClose]);

  if (!modal) return null;

  return (
    <div
      ref={dialogRef}
      className='pg-backdrop'
      data-kind={modal.kind}
      role={modal.kind === 'alert' ? 'alertdialog' : 'dialog'}
      aria-modal='true'
      aria-labelledby='pg-modal-title'
    >
      <Window className='pg-modal-window'>
        <WindowHeader className='pg-window-header'>
          <span id='pg-modal-title'>{modal.title}</span>
          {modal.kind === 'modal' && (
            <Button
              size='sm'
              square
              aria-label='Close dialog'
              onClick={onClose}
            >
              x
            </Button>
          )}
        </WindowHeader>
        <WindowContent
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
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
  isActive,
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
  isActive: boolean;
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

  const focusKey = drawer.open
    ? `${drawer.mode}:${
        drawer.mode === 'inspector' ? drawer.focusComponent || '' : ''
      }`
    : 'closed';

  useDialogFocusTrap(drawer.open, isActive, drawerRef, { focusKey });

  useEffect(() => {
    if (!drawer.open || !isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [drawer.open, isActive, onClose]);

  useEffect(() => {
    const el = drawerRef.current;
    if (!drawer.open || !el) return;
    const handleBackdropClick = (e: MouseEvent) => {
      if (e.target === el) onClose();
    };
    el.addEventListener('click', handleBackdropClick);
    return () => el.removeEventListener('click', handleBackdropClick);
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
                className='pg-drawer-nav-tree'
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
              <Frame
                variant='status'
                style={{ padding: '6px 8px', fontSize: 12 }}
              >
                Active theme: <strong>{themeKey}</strong>
              </Frame>
              <Frame variant='field' style={{ padding: 8 }}>
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                >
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
  isActive,
  onClose,
  onNavigate,
  onOpenCmdk,
  onFireAlert
}: {
  open: boolean;
  isActive: boolean;
  onClose: () => void;
  onNavigate: (view: ViewId) => void;
  onOpenCmdk: () => void;
  onFireAlert: (kind: AlertKind) => void;
}) {
  const items = useMemo<KeyboardMenuEntry[]>(
    () => [
      {
        id: 'start-workbench',
        label: 'Component workbench',
        onSelect: () => onNavigate('workbench')
      },
      {
        id: 'start-examples',
        label: 'Working examples',
        onSelect: () => onNavigate('examples')
      },
      {
        id: 'start-catalog',
        label: 'Component catalog',
        onSelect: () => onNavigate('catalog')
      },
      {
        id: 'start-themes',
        label: 'Theme studio',
        onSelect: () => onNavigate('themes')
      },
      {
        id: 'start-docs',
        label: 'Docs and setup',
        onSelect: () => onNavigate('docs')
      },
      { id: 'start-sep', separator: true },
      {
        id: 'start-cmdk',
        label: 'Run / Command (Ctrl+K)',
        transfersFocus: true,
        onSelect: onOpenCmdk
      },
      {
        id: 'start-alert',
        label: 'Send tray alert',
        onSelect: () => onFireAlert('success')
      }
    ],
    [onNavigate, onOpenCmdk, onFireAlert]
  );

  return (
    <KeyboardMenu
      open={open}
      isActive={isActive}
      ariaLabel='Start menu'
      items={items}
      onClose={onClose}
      className='pg-start-popover'
      minWidth={210}
    />
  );
}

export function TrayAlertStack({
  alerts,
  onDismiss
}: {
  alerts: TrayAlert[];
  onDismiss: (id: number) => void;
}) {
  const dragStart = useRef<{
    id: number;
    pointerId: number;
    x: number;
    y: number;
    t: number;
  } | null>(null);

  if (alerts.length === 0) return null;

  const clearDrag = (pointerId?: number) => {
    if (pointerId === undefined || dragStart.current?.pointerId === pointerId) {
      dragStart.current = null;
    }
  };

  return (
    <div className='pg-toast-stack' aria-live='polite' aria-label='Tray alerts'>
      {alerts.map(alert => (
        <div
          key={alert.id}
          className='pg-toast-item'
          data-closing={alert.closing ? 'true' : 'false'}
          onPointerDown={e => {
            if ((e.target as HTMLElement).closest('button')) return;
            try {
              e.currentTarget.setPointerCapture?.(e.pointerId);
            } catch {
              // Ignore synthetic pointer capture errors
            }
            dragStart.current = {
              id: alert.id,
              pointerId: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              t: performance.now()
            };
          }}
          onPointerUp={e => {
            const start = dragStart.current;
            if (
              !start ||
              start.id !== alert.id ||
              start.pointerId !== e.pointerId
            ) {
              return;
            }
            dragStart.current = null;
            try {
              if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                e.currentTarget.releasePointerCapture?.(e.pointerId);
              }
            } catch {
              // Ignore release errors
            }
            const dx = e.clientX - start.x;
            const dy = e.clientY - start.y;
            const dt = Math.max(1, performance.now() - start.t);
            const velocity = Math.max(dx, dy) / dt;
            if (dx > 72 || dy > 72 || velocity > 0.11) {
              onDismiss(alert.id);
            }
          }}
          onPointerCancel={e => clearDrag(e.pointerId)}
          onLostPointerCapture={e => clearDrag(e.pointerId)}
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
