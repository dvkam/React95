export const COMMAND_PALETTE_SNIPPET = `import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Button,
  Frame,
  MenuListItem,
  TextInput,
  Window,
  WindowContent,
  WindowHeader
} from 'kit95';

type CommandItem = {
  id: string;
  label: string;
  group: string;
  pageId?: string;
  targetPageId?: string;
};

const PAGE_STEP = 4;

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function hasBlockingAlertDialog(): boolean {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[role="alertdialog"]')
  ).some(el => {
    if (
      el.hidden ||
      el.getAttribute('aria-hidden') === 'true' ||
      el.closest('[hidden], [aria-hidden="true"], dialog:not([open])')
    ) {
      return false;
    }
    if (el.tagName === 'DIALOG' && !el.hasAttribute('open')) return false;
    if (window.getComputedStyle(el).visibility === 'hidden') return false;
    for (
      let node: HTMLElement | null = el;
      node;
      node = node.parentElement
    ) {
      if (window.getComputedStyle(node).display === 'none') return false;
    }
    return true;
  });
}

const COMMANDS: CommandItem[] = [
  { id: 'open-workbench', label: 'Open Workbench', group: 'Views' },
  { id: 'open-catalog', label: 'Open Component catalog', group: 'Views' },
  { id: 'open-docs', label: 'Open Docs and setup', group: 'Views' },
  {
    id: 'browse-themes',
    label: 'Browse themes',
    group: 'Themes',
    targetPageId: 'themes'
  },
  {
    id: 'theme-original',
    label: 'Switch theme: Original',
    group: 'Themes',
    pageId: 'themes'
  },
  {
    id: 'theme-dark',
    label: 'Switch theme: Tokyo Dark',
    group: 'Themes',
    pageId: 'themes'
  },
  {
    id: 'theme-vapor',
    label: 'Switch theme: Vapor Teal',
    group: 'Themes',
    pageId: 'themes'
  },
  {
    id: 'theme-matrix',
    label: 'Switch theme: Matrix',
    group: 'Themes',
    pageId: 'themes'
  },
  { id: 'toggle-rtl', label: 'Toggle RTL layout', group: 'Actions' },
  { id: 'toggle-zoom', label: 'Toggle 200% zoom', group: 'Actions' },
  { id: 'reset-state', label: 'Reset settings', group: 'Actions' }
];

export function QuickCommand({ onRun }: { onRun: (id: string) => void }) {
  const baseId = useId();
  const titleId = \`\${baseId}-title\`;
  const listboxId = \`\${baseId}-listbox\`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pageStack, setPageStack] = useState<string[]>(['root']);
  const [activeIndex, setActiveIndex] = useState(0);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  const selectedBg = 'var(--kit95-hover-background, #060084)';
  const selectedFg = 'var(--kit95-material-text-invert, #fefefe)';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (hasBlockingAlertDialog()) return;
        e.preventDefault();
        setOpen(prev => {
          if (!prev) {
            setQuery('');
            setPageStack(['root']);
            setActiveIndex(0);
          }
          return !prev;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      inputRef.current?.focus();
    } else if (wasOpenRef.current) {
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (
        prev &&
        prev.isConnected &&
        prev !== document.body &&
        (!document.activeElement || document.activeElement === document.body)
      ) {
        prev.focus();
      }
    }
    wasOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.key === 'Process') return;
      if (hasBlockingAlertDialog()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const container = dialogRef.current;
      if (!container) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter(el => el.getAttribute('aria-hidden') !== 'true');
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) {
        e.preventDefault();
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      const currentIdx = active ? focusables.indexOf(active) : -1;
      if (e.shiftKey) {
        if (currentIdx <= 0) {
          e.preventDefault();
          last.focus();
        }
      } else if (currentIdx === -1 || currentIdx === focusables.length - 1) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  const currentPageId = pageStack[pageStack.length - 1] ?? 'root';

  const { groups, flatItems } = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const candidates =
      currentPageId === 'root'
        ? trimmed
          ? COMMANDS
          : COMMANDS.filter(item => !item.pageId)
        : COMMANDS.filter(item => item.pageId === currentPageId);

    const matched = trimmed
      ? candidates.filter(
          item =>
            item.label.toLowerCase().includes(trimmed) ||
            item.group.toLowerCase().includes(trimmed)
        )
      : candidates;

    const buckets = new Map<string, CommandItem[]>();
    for (const item of matched) {
      const list = buckets.get(item.group);
      if (list) {
        list.push(item);
      } else {
        buckets.set(item.group, [item]);
      }
    }

    let offset = 0;
    const builtGroups = Array.from(buckets.entries()).map(([name, items]) => {
      const group = { name, startIndex: offset, items };
      offset += items.length;
      return group;
    });
    return { groups: builtGroups, flatItems: builtGroups.flatMap(g => g.items) };
  }, [currentPageId, query]);

  const safeIndex = Math.min(activeIndex, Math.max(0, flatItems.length - 1));
  const activeOption = flatItems[safeIndex];
  optionRefs.current.length = flatItems.length;

  useEffect(() => {
    if (!open || flatItems.length === 0) return;
    optionRefs.current[safeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [open, safeIndex, flatItems.length]);

  const announcement = !open
    ? ''
    : activeOption
      ? \`\${flatItems.length} \${flatItems.length === 1 ? 'command' : 'commands'}. \${activeOption.label}, \${activeOption.group}, \${safeIndex + 1} of \${flatItems.length}\`
      : '0 commands. No matching commands.';

  const liveRegion = (
    <div
      role='status'
      aria-live='polite'
      aria-atomic='true'
      style={{
        position: 'absolute',
        width: 1,
        height: 1,
        padding: 0,
        margin: -1,
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0
      }}
    >
      {announcement}
    </div>
  );

  const popPage = () => {
    setPageStack(prev => (prev.length > 1 ? prev.slice(0, -1) : prev));
    setQuery('');
    setActiveIndex(0);
    inputRef.current?.focus();
  };

  const runItem = (item: CommandItem) => {
    if (item.targetPageId) {
      const target = item.targetPageId;
      setPageStack(prev => [...prev, target]);
      setQuery('');
      setActiveIndex(0);
      inputRef.current?.focus();
      return;
    }
    onRun(item.id);
    setOpen(false);
  };

  return (
    <>
      {liveRegion}
      {open ? (
        <div
          ref={dialogRef}
      role='dialog'
      aria-modal='true'
      aria-labelledby={titleId}
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: 'rgba(0, 0, 0, 0.35)',
        zIndex: 1000
      }}
      onClick={e => {
        if (e.target === dialogRef.current) setOpen(false);
      }}
    >
      <Window style={{ width: 520, maxWidth: '100%' }}>
        <WindowHeader
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span id={titleId}>
            {currentPageId === 'root'
              ? 'Run / Command'
              : \`Run / Command - \${currentPageId}\`}
          </span>
          <Button
            size='sm'
            square
            aria-label='Close'
            onClick={() => setOpen(false)}
          >
            x
          </Button>
        </WindowHeader>
        <WindowContent
          style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
        >
          {pageStack.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button size='sm' onClick={popPage}>
                Back
              </Button>
              <Frame
                variant='status'
                style={{ flex: 1, padding: '2px 6px', fontSize: 12 }}
              >
                {\`C:\\\\Command\\\\\${pageStack.slice(1).join('\\\\')}\`}
              </Frame>
            </div>
          )}
          <TextInput
            ref={inputRef}
            fullWidth
            role='combobox'
            aria-label='Filter commands'
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete='list'
            aria-activedescendant={
              activeOption ? \`\${baseId}-opt-\${activeOption.id}\` : undefined
            }
            value={query}
            placeholder='Type a command...'
            onChange={e => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || e.key === 'Process') return;
              if (e.key === 'ArrowDown' && flatItems.length > 0) {
                e.preventDefault();
                setActiveIndex(i => (i + 1) % flatItems.length);
              } else if (e.key === 'ArrowUp' && flatItems.length > 0) {
                e.preventDefault();
                setActiveIndex(
                  i => (i - 1 + flatItems.length) % flatItems.length
                );
              } else if (
                e.key === 'Home' &&
                !e.shiftKey &&
                !e.ctrlKey &&
                !e.metaKey &&
                !e.altKey &&
                flatItems.length > 0
              ) {
                e.preventDefault();
                setActiveIndex(0);
              } else if (
                e.key === 'End' &&
                !e.shiftKey &&
                !e.ctrlKey &&
                !e.metaKey &&
                !e.altKey &&
                flatItems.length > 0
              ) {
                e.preventDefault();
                setActiveIndex(flatItems.length - 1);
              } else if (e.key === 'PageDown' && flatItems.length > 0) {
                e.preventDefault();
                setActiveIndex(i => Math.min(flatItems.length - 1, i + PAGE_STEP));
              } else if (e.key === 'PageUp' && flatItems.length > 0) {
                e.preventDefault();
                setActiveIndex(i => Math.max(0, i - PAGE_STEP));
              } else if (e.key === 'Enter' && activeOption) {
                e.preventDefault();
                runItem(activeOption);
              } else if (
                e.key === 'Backspace' &&
                query === '' &&
                pageStack.length > 1
              ) {
                e.preventDefault();
                popPage();
              }
            }}
          />
          <Frame
            variant='field'
            tabIndex={-1}
            style={{ maxHeight: 160, overflowY: 'auto', padding: 4 }}
          >
            <div id={listboxId} role='listbox' aria-label='Commands'>
              {groups.map((group, groupIdx) => {
                const groupHeaderId = \`\${baseId}-group-\${groupIdx}\`;
                return (
                  <div
                    key={group.name}
                    role='group'
                    aria-labelledby={groupHeaderId}
                  >
                    <div
                      id={groupHeaderId}
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '4px 8px 2px',
                        opacity: 0.75
                      }}
                    >
                      {group.name}
                    </div>
                    {group.items.map((item, itemIdx) => {
                      const idx = group.startIndex + itemIdx;
                      const isSelected = idx === safeIndex;
                      return (
                        <MenuListItem
                          key={item.id}
                          id={\`\${baseId}-opt-\${item.id}\`}
                          ref={el => {
                            optionRefs.current[idx] = el;
                          }}
                          role='option'
                          aria-selected={isSelected}
                          size='sm'
                          style={
                            isSelected
                              ? {
                                  background: selectedBg,
                                  color: selectedFg,
                                  fontWeight: 700
                                }
                              : undefined
                          }
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => runItem(item)}
                        >
                          <span>{item.label}</span>
                          {item.targetPageId ? (
                            <span aria-hidden='true'>&gt;</span>
                          ) : null}
                        </MenuListItem>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            {flatItems.length === 0 && (
              <div style={{ padding: '12px 8px', fontSize: 12 }}>
                No matching commands.
              </div>
            )}
          </Frame>
        </WindowContent>
      </Window>
      </div>
      ) : null}
    </>
  );
}`;
