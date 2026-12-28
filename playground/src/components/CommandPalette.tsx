import {
  Button,
  Frame,
  MenuListItem,
  TextInput,
  Window,
  WindowContent,
  WindowHeader
} from 'kit95';
import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  getReadableSelectedColors,
  type Theme,
  THEME_ENTRIES,
  type ThemeKey
} from '../themes';
import type {
  AlertKind,
  ExampleId,
  StressMode,
  ViewId,
  WorkbenchComponentId
} from '../types';
import { CATALOG_ITEMS } from '../views/CatalogView';
import { useDialogFocusTrap } from './focus';

export type CommandSwatch = {
  header: string;
  material: string;
  desktop: string;
};

export type CommandItem = {
  id: string;
  label: string;
  group: string;
  rootGroup?: string;
  description?: string;
  hint?: string;
  shortcut?: string;
  keywords?: string[];
  pageId?: string;
  showOnRoot?: boolean;
  targetPageId?: string;
  swatch?: CommandSwatch;
  disabled?: boolean;
  run?: () => void;
};

export type CommandPage = {
  id: string;
  title: string;
  pathSegment: string;
  placeholder?: string;
};

export type HighlightSegment = {
  text: string;
  matched: boolean;
};

function subsequenceMatch(
  text: string,
  token: string
): { score: number; indices: number[] } | null {
  if (!token) return null;
  const lower = text.toLowerCase();
  const indices: number[] = [];
  let cursor = 0;
  let score = 0;
  let prevIdx = -2;

  for (let i = 0; i < token.length; i += 1) {
    const ch = token.charAt(i);
    const found = lower.indexOf(ch, cursor);
    if (found === -1) return null;
    indices.push(found);
    if (found === 0) {
      score += 12;
    } else if (found === prevIdx + 1) {
      score += 8;
    } else if (/[\s\-_/:]/.test(lower.charAt(found - 1))) {
      score += 10;
    } else {
      score += 3;
    }
    prevIdx = found;
    cursor = found + 1;
  }

  return { score, indices };
}

export function scoreCommand(item: CommandItem, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  const labelLower = item.label.toLowerCase();
  const groupLower = (item.rootGroup ?? item.group).toLowerCase();
  const secondaryGroupLower = item.group.toLowerCase();
  const hintLower = (item.hint ?? '').toLowerCase();
  const descLower = (item.description ?? '').toLowerCase();
  const keywordsLower = (item.keywords ?? []).join(' ').toLowerCase();
  const haystack = `${labelLower} ${groupLower} ${secondaryGroupLower} ${hintLower} ${descLower} ${keywordsLower}`;

  const tokens = q.split(/\s+/).filter(Boolean);
  let totalScore = 0;

  if (labelLower === q) {
    totalScore += 140;
  } else if (labelLower.startsWith(q)) {
    totalScore += 100;
  } else if (labelLower.includes(q)) {
    const idx = labelLower.indexOf(q);
    const isBoundary =
      idx === 0 || /[\s\-_/:]/.test(labelLower.charAt(idx - 1));
    totalScore += isBoundary ? 80 : 60;
  }

  for (const token of tokens) {
    const labelIdx = labelLower.indexOf(token);
    if (labelIdx !== -1) {
      const isBoundary =
        labelIdx === 0 || /[\s\-_/:]/.test(labelLower.charAt(labelIdx - 1));
      totalScore += isBoundary ? 42 : 28;
      continue;
    }
    if (haystack.includes(token)) {
      totalScore += 18;
      continue;
    }
    const fuzzy = subsequenceMatch(labelLower, token);
    if (fuzzy) {
      totalScore += Math.min(34, 10 + Math.floor(fuzzy.score / 2));
      continue;
    }
    return 0;
  }

  // Prefer concise matches slightly when scores tie
  return totalScore + Math.max(0, 12 - Math.floor(item.label.length / 8));
}

export function getHighlightSegments(
  label: string,
  rawQuery: string
): HighlightSegment[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [{ text: label, matched: false }];

  const lower = label.toLowerCase();
  const matchedIndices = new Set<number>();
  const tokens = q.split(/\s+/).filter(Boolean);

  for (const token of tokens) {
    const idx = lower.indexOf(token);
    if (idx !== -1) {
      for (let i = idx; i < idx + token.length; i += 1) {
        matchedIndices.add(i);
      }
    } else {
      const fuzzy = subsequenceMatch(label, token);
      if (fuzzy) {
        for (const i of fuzzy.indices) {
          matchedIndices.add(i);
        }
      }
    }
  }

  if (matchedIndices.size === 0) {
    return [{ text: label, matched: false }];
  }

  const segments: HighlightSegment[] = [];
  let start = 0;
  let currentMatched = matchedIndices.has(0);

  for (let i = 1; i <= label.length; i += 1) {
    const nextMatched =
      i < label.length ? matchedIndices.has(i) : !currentMatched;
    if (i === label.length || nextMatched !== currentMatched) {
      segments.push({
        text: label.slice(start, i),
        matched: currentMatched
      });
      start = i;
      currentMatched = nextMatched;
    }
  }

  return segments;
}

type CommandGroupBucket = {
  name: string;
  startIndex: number;
  items: CommandItem[];
};

const PAGE_JUMP_STEP = 6;

function matchesShortcut(
  e: {
    key: string;
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
  },
  shortcut: string
): boolean {
  const parts = shortcut
    .split('+')
    .map(part => part.trim().toLowerCase())
    .filter(Boolean);
  if (parts.length === 0) return false;
  const key = parts[parts.length - 1];
  const modifiers = new Set(parts.slice(0, -1));
  const needsCtrl = modifiers.has('ctrl') || modifiers.has('control');
  const needsMeta = modifiers.has('cmd') || modifiers.has('meta');
  const needsAlt = modifiers.has('alt');
  const needsShift = modifiers.has('shift');
  if (needsCtrl !== e.ctrlKey) return false;
  if (needsMeta !== e.metaKey) return false;
  if (needsAlt !== e.altKey) return false;
  if (needsShift !== e.shiftKey) return false;
  return e.key.toLowerCase() === key;
}

export function CommandPaletteDialog({
  open,
  isActive,
  theme,
  title = 'Run / Command',
  placeholder = 'Filter views, components, or themes...',
  inputAriaLabel = 'Filter commands',
  listboxAriaLabel = 'Available commands',
  initialQuery = '',
  initialPageId = 'root',
  pages = [],
  commands,
  recentIds = [],
  onClearRecent,
  onClose,
  onExecute,
  embedded = false,
  maxSearchResults = 40
}: {
  open: boolean;
  isActive: boolean;
  theme: Theme;
  title?: string;
  placeholder?: string;
  inputAriaLabel?: string;
  listboxAriaLabel?: string;
  initialQuery?: string;
  initialPageId?: string;
  pages?: CommandPage[];
  commands: CommandItem[];
  recentIds?: string[];
  onClearRecent?: () => void;
  onClose: () => void;
  onExecute?: (item: CommandItem) => void;
  embedded?: boolean;
  maxSearchResults?: number;
}) {
  const reactId = useId();
  const idPrefix = embedded ? `pg-cmdk-emb-${reactId}` : 'pg-cmdk';
  const listboxId = embedded ? `${idPrefix}-listbox` : 'pg-cmdk-listbox';
  const titleId = embedded ? `${idPrefix}-title` : 'pg-cmdk-title';

  const [query, setQuery] = useState(initialQuery);
  const [pageStack, setPageStack] = useState<string[]>(
    initialPageId && initialPageId !== 'root'
      ? ['root', initialPageId]
      : ['root']
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [pinnedItemId, setPinnedItemId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const listFrameRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  useDialogFocusTrap(!embedded && open, !embedded && isActive, dialogRef, {
    initialFocusRef: inputRef
  });

  const [prevOpen, setPrevOpen] = useState(open);
  if (open && !prevOpen) {
    setPrevOpen(true);
    setQuery(initialQuery);
    setPageStack(
      initialPageId && initialPageId !== 'root'
        ? ['root', initialPageId]
        : ['root']
    );
    setActiveIndex(0);
    setPinnedItemId(null);
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  const currentPageId = pageStack[pageStack.length - 1] ?? 'root';
  const currentPage = useMemo(
    () => pages.find(p => p.id === currentPageId) ?? null,
    [pages, currentPageId]
  );

  useEffect(() => {
    if (embedded) return;
    const el = dialogRef.current;
    if (!open || !el) return;
    const handleBackdropClick = (e: MouseEvent) => {
      if (e.target === el) onClose();
    };
    el.addEventListener('click', handleBackdropClick);
    return () => el.removeEventListener('click', handleBackdropClick);
  }, [embedded, open, onClose]);

  useEffect(() => {
    if (embedded || !open || !isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [embedded, open, isActive, onClose]);

  const { groups, flatItems } = useMemo(() => {
    const trimmed = query.trim();
    const isRoot = currentPageId === 'root';

    if (!trimmed) {
      const buckets = new Map<string, CommandItem[]>();
      const pushToBucket = (groupName: string, item: CommandItem) => {
        const list = buckets.get(groupName);
        if (list) {
          list.push(item);
        } else {
          buckets.set(groupName, [item]);
        }
      };

      if (isRoot && recentIds.length > 0) {
        const byId = new Map(commands.map(c => [c.id, c]));
        for (const id of recentIds.slice(0, 4)) {
          const found = byId.get(id);
          if (found && !found.targetPageId && !found.disabled) {
            pushToBucket('Recent', found);
          }
        }
      }

      const recentSet = new Set(buckets.get('Recent')?.map(i => i.id) ?? []);

      for (const item of commands) {
        if (isRoot) {
          if (item.pageId && !item.showOnRoot) continue;
          if (recentSet.has(item.id)) continue;
          pushToBucket(item.rootGroup ?? item.group, item);
        } else {
          if (item.pageId !== currentPageId) continue;
          pushToBucket(item.group, item);
        }
      }

      let offset = 0;
      const builtGroups: CommandGroupBucket[] = Array.from(
        buckets.entries()
      ).map(([name, items]) => {
        const group: CommandGroupBucket = { name, startIndex: offset, items };
        offset += items.length;
        return group;
      });
      const flat = builtGroups.flatMap(g => g.items);
      return { groups: builtGroups, flatItems: flat };
    }

    // Non-empty query: score and group
    const candidates = isRoot
      ? commands
      : commands.filter(item => item.pageId === currentPageId);

    const scored = candidates
      .map(item => ({ item, score: scoreCommand(item, trimmed) }))
      .filter(entry => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSearchResults);

    const buckets = new Map<string, CommandItem[]>();
    for (const { item } of scored) {
      const groupName = isRoot
        ? item.pageId === 'themes'
          ? 'Themes'
          : (item.rootGroup ?? item.group)
        : item.group;
      const list = buckets.get(groupName);
      if (list) {
        list.push(item);
      } else {
        buckets.set(groupName, [item]);
      }
    }

    let offset = 0;
    const builtGroups: CommandGroupBucket[] = Array.from(buckets.entries()).map(
      ([name, items]) => {
        const group: CommandGroupBucket = { name, startIndex: offset, items };
        offset += items.length;
        return group;
      }
    );
    const flat = builtGroups.flatMap(g => g.items);
    return { groups: builtGroups, flatItems: flat };
  }, [commands, currentPageId, maxSearchResults, query, recentIds]);

  const enabledIndices = useMemo(() => {
    const indices: number[] = [];
    for (let i = 0; i < flatItems.length; i += 1) {
      if (!flatItems[i]?.disabled) {
        indices.push(i);
      }
    }
    return indices;
  }, [flatItems]);

  const safeActiveIndex = useMemo(() => {
    if (flatItems.length === 0) return 0;
    if (pinnedItemId) {
      const pinnedIdx = flatItems.findIndex(
        item => item.id === pinnedItemId && !item.disabled
      );
      if (pinnedIdx !== -1) return pinnedIdx;
    }
    const clamped = Math.min(activeIndex, flatItems.length - 1);
    if (!flatItems[clamped]?.disabled) return clamped;
    return enabledIndices[0] ?? 0;
  }, [activeIndex, enabledIndices, flatItems, pinnedItemId]);

  useEffect(() => {
    if (!open || flatItems.length === 0) return;
    const option = optionRefs.current[safeActiveIndex];
    if (!option) return;
    if (!embedded) {
      if (
        typeof (option as { scrollIntoView?: unknown }).scrollIntoView ===
        'function'
      ) {
        option.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    if (document.activeElement !== inputRef.current) return;
    const container = listFrameRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const optionRect = option.getBoundingClientRect();
    if (optionRect.top < containerRect.top) {
      container.scrollTop -= containerRect.top - optionRect.top;
    } else if (optionRect.bottom > containerRect.bottom) {
      container.scrollTop += optionRect.bottom - containerRect.bottom;
    }
  }, [embedded, open, safeActiveIndex, flatItems.length]);

  const selectedColors = useMemo(
    () => getReadableSelectedColors(theme),
    [theme]
  );

  const selectIndex = useCallback((idx: number) => {
    setPinnedItemId(null);
    setActiveIndex(idx);
  }, []);

  const popPage = useCallback(() => {
    setPageStack(prev => (prev.length > 1 ? prev.slice(0, -1) : prev));
    setQuery('');
    selectIndex(0);
    inputRef.current?.focus();
  }, [selectIndex]);

  const moveSelection = useCallback(
    (delta: number) => {
      if (enabledIndices.length === 0) return;
      const currentPos = enabledIndices.indexOf(safeActiveIndex);
      const nextPos =
        currentPos === -1
          ? 0
          : (currentPos + delta + enabledIndices.length) %
            enabledIndices.length;
      selectIndex(enabledIndices[nextPos] ?? 0);
    },
    [enabledIndices, safeActiveIndex, selectIndex]
  );

  const runItem = useCallback(
    (item: CommandItem | undefined) => {
      if (!item || item.disabled) return;
      if (item.targetPageId) {
        setPageStack(prev => [...prev, item.targetPageId as string]);
        setQuery('');
        selectIndex(0);
        inputRef.current?.focus();
        return;
      }
      if (embedded) {
        setPinnedItemId(item.id);
      }
      item.run?.();
      onExecute?.(item);
      if (!embedded) {
        onClose();
      }
    },
    [embedded, onClose, onExecute, selectIndex]
  );

  const pathDisplay = useMemo(() => {
    const segments = pageStack.map(id => {
      if (id === 'root') return 'Command';
      return pages.find(p => p.id === id)?.pathSegment ?? id;
    });
    return `C:\\${segments.join('\\')}`;
  }, [pageStack, pages]);

  if (!open) return null;

  const activeItem = flatItems[safeActiveIndex];
  const activeOptionId = activeItem
    ? `${idPrefix}-option-${activeItem.id}`
    : undefined;

  const windowNode = (
    <Window
      className={
        embedded ? 'pg-cmdk-window pg-cmdk-embedded' : 'pg-cmdk-window'
      }
    >
      <WindowHeader className='pg-window-header'>
        <div className='pg-window-title'>
          <svg
            width='14'
            height='14'
            viewBox='0 0 14 14'
            aria-hidden='true'
            style={{ flexShrink: 0 }}
          >
            <rect
              x='1'
              y='1'
              width='12'
              height='12'
              fill='#000000'
              stroke='#ffffff'
              strokeWidth='1'
            />
            <path
              d='M3.5 4.5 L6.5 7 L3.5 9.5'
              fill='none'
              stroke='#c0c0c0'
              strokeWidth='1.4'
              strokeLinecap='square'
            />
            <line
              x1='7.5'
              y1='9.5'
              x2='10.5'
              y2='9.5'
              stroke='#c0c0c0'
              strokeWidth='1.4'
            />
          </svg>
          <span id={titleId}>
            {currentPage ? `${title} - ${currentPage.title}` : title}
          </span>
        </div>
        {!embedded && (
          <Button
            size='sm'
            square
            aria-label='Close command palette'
            onClick={onClose}
          >
            x
          </Button>
        )}
      </WindowHeader>

      <WindowContent
        className='pg-cmdk-content'
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          overflow: 'hidden'
        }}
      >
        {pageStack.length > 1 && (
          <div className='pg-cmdk-pathbar'>
            <Button
              size='sm'
              onClick={popPage}
              aria-label='Back to previous command level'
            >
              Back
            </Button>
            <Frame variant='status' className='pg-cmdk-path'>
              {pathDisplay}
            </Frame>
          </div>
        )}

        <div className='pg-cmdk-input-row'>
          <TextInput
            ref={inputRef}
            fullWidth
            role='combobox'
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete='list'
            aria-activedescendant={activeOptionId}
            value={query}
            placeholder={currentPage?.placeholder ?? placeholder}
            aria-label={inputAriaLabel}
            onChange={e => {
              setQuery(e.target.value);
              selectIndex(0);
            }}
            onKeyDown={e => {
              if (
                e.defaultPrevented ||
                e.nativeEvent.isComposing ||
                e.key === 'Process' ||
                e.keyCode === 229
              )
                return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                moveSelection(1);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                moveSelection(-1);
              } else if (e.key === 'Home') {
                e.preventDefault();
                if (enabledIndices[0] !== undefined) {
                  selectIndex(enabledIndices[0]);
                }
              } else if (e.key === 'End') {
                e.preventDefault();
                const last = enabledIndices[enabledIndices.length - 1];
                if (last !== undefined) {
                  selectIndex(last);
                }
              } else if (e.key === 'PageDown') {
                e.preventDefault();
                if (enabledIndices.length > 0) {
                  const pos = Math.max(
                    0,
                    enabledIndices.indexOf(safeActiveIndex)
                  );
                  const next = Math.min(
                    enabledIndices.length - 1,
                    pos + PAGE_JUMP_STEP
                  );
                  selectIndex(enabledIndices[next] ?? 0);
                }
              } else if (e.key === 'PageUp') {
                e.preventDefault();
                if (enabledIndices.length > 0) {
                  const pos = Math.max(
                    0,
                    enabledIndices.indexOf(safeActiveIndex)
                  );
                  const next = Math.max(0, pos - PAGE_JUMP_STEP);
                  selectIndex(enabledIndices[next] ?? 0);
                }
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runItem(flatItems[safeActiveIndex]);
              } else if (
                e.key === 'Backspace' &&
                query === '' &&
                pageStack.length > 1
              ) {
                e.preventDefault();
                popPage();
              } else if (e.ctrlKey || e.metaKey || e.altKey) {
                const shortcutMatch = flatItems.find(
                  item =>
                    !item.disabled &&
                    item.shortcut &&
                    matchesShortcut(e, item.shortcut)
                );
                if (shortcutMatch) {
                  e.preventDefault();
                  runItem(shortcutMatch);
                }
              }
            }}
          />
          {query !== '' && (
            <Button
              size='sm'
              aria-label='Clear filter'
              onClick={() => {
                setQuery('');
                selectIndex(0);
                inputRef.current?.focus();
              }}
            >
              Clear
            </Button>
          )}
        </div>

        <Frame
          ref={listFrameRef}
          variant='field'
          className='pg-cmdk-list-frame'
          style={{
            flex: 1,
            minHeight: 96,
            maxHeight: embedded ? 250 : 300,
            overflowY: 'auto',
            padding: 4
          }}
        >
          <div
            id={listboxId}
            role='listbox'
            aria-label={listboxAriaLabel}
            style={{ margin: 0, padding: 0 }}
          >
            {groups.map((bucket, groupIdx) => {
              const groupHeaderId = `${idPrefix}-group-${groupIdx}`;
              return (
                <div
                  key={bucket.name}
                  role='group'
                  aria-labelledby={groupHeaderId}
                  className='pg-cmdk-group'
                >
                  <div className='pg-cmdk-group-head'>
                    <span id={groupHeaderId}>{bucket.name}</span>
                    <span
                      className='pg-cmdk-group-meta pg-tabular'
                      aria-hidden='true'
                    >
                      {bucket.items.length}
                    </span>
                  </div>
                  {bucket.items.map((item, itemIdx) => {
                    const idx = bucket.startIndex + itemIdx;
                    const isSelected =
                      idx === safeActiveIndex && !item.disabled;
                    const segments = getHighlightSegments(item.label, query);
                    return (
                      <MenuListItem
                        key={item.id}
                        id={`${idPrefix}-option-${item.id}`}
                        ref={(el: HTMLLIElement | null) => {
                          optionRefs.current[idx] = el;
                        }}
                        role='option'
                        aria-selected={isSelected}
                        aria-disabled={item.disabled ? 'true' : undefined}
                        disabled={item.disabled ?? false}
                        data-active={isSelected ? 'true' : 'false'}
                        size='sm'
                        className='pg-cmdk-option'
                        style={{
                          fontWeight: isSelected ? 700 : 400,
                          background: isSelected
                            ? selectedColors.bg
                            : undefined,
                          color: isSelected ? selectedColors.fg : undefined
                        }}
                        onMouseMove={e => {
                          const prev = lastPointerRef.current;
                          if (
                            prev &&
                            prev.x === e.clientX &&
                            prev.y === e.clientY
                          ) {
                            return;
                          }
                          lastPointerRef.current = {
                            x: e.clientX,
                            y: e.clientY
                          };
                          if (!item.disabled && safeActiveIndex !== idx) {
                            selectIndex(idx);
                          }
                        }}
                        onClick={() => runItem(item)}
                      >
                        <span className='pg-cmdk-option-main'>
                          {item.swatch && (
                            <span
                              className='pg-cmdk-swatch'
                              aria-hidden='true'
                              style={{
                                background: item.swatch.material,
                                boxShadow: `inset 0 4px 0 ${item.swatch.header}, inset 0 -3px 0 ${item.swatch.desktop}`
                              }}
                            />
                          )}
                          <span className='pg-cmdk-option-text'>
                            <span className='pg-cmdk-option-label'>
                              {segments.map((seg, segIdx) =>
                                seg.matched ? (
                                  <mark
                                    key={segIdx}
                                    className='pg-cmdk-mark'
                                    data-selected={
                                      isSelected ? 'true' : 'false'
                                    }
                                  >
                                    {seg.text}
                                  </mark>
                                ) : (
                                  <React.Fragment key={segIdx}>
                                    {seg.text}
                                  </React.Fragment>
                                )
                              )}
                            </span>
                            {item.description && (
                              <span
                                className='pg-cmdk-option-desc pg-hide-sm'
                                style={{
                                  opacity: isSelected ? 0.92 : 0.72
                                }}
                              >
                                {item.description}
                              </span>
                            )}
                          </span>
                        </span>
                        <span className='pg-cmdk-option-right'>
                          {item.shortcut ? (
                            <kbd className='pg-kbd'>{item.shortcut}</kbd>
                          ) : item.targetPageId ? (
                            <span
                              className='pg-cmdk-hint'
                              style={{ opacity: isSelected ? 0.95 : 0.75 }}
                            >
                              {item.hint ? `${item.hint} >` : '>'}
                            </span>
                          ) : (
                            <span
                              className='pg-cmdk-hint'
                              style={{ opacity: isSelected ? 0.95 : 0.75 }}
                            >
                              {item.hint ? item.hint : item.group}
                            </span>
                          )}
                        </span>
                      </MenuListItem>
                    );
                  })}
                </div>
              );
            })}
          </div>
          {flatItems.length === 0 && (
            <div className='pg-cmdk-empty'>
              <div role='status'>
                No matching commands for &quot;{query.trim()}&quot;.
              </div>
              <Button
                size='sm'
                onClick={() => {
                  setQuery('');
                  selectIndex(0);
                  inputRef.current?.focus();
                }}
              >
                Reset filter
              </Button>
            </div>
          )}
        </Frame>

        <Frame
          variant='status'
          className='pg-cmdk-footer'
          style={{ padding: '4px 8px', fontSize: 12 }}
        >
          <span
            className='pg-tabular'
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <span>
              {flatItems.length}{' '}
              {flatItems.length === 1 ? 'command' : 'commands'}
            </span>
            {groups.some(b => b.name === 'Recent') && onClearRecent && (
              <button
                type='button'
                className='pg-cmdk-inline-btn'
                onClick={() => {
                  onClearRecent();
                  inputRef.current?.focus();
                }}
              >
                Clear recent
              </button>
            )}
          </span>
          <span className='pg-cmdk-footer-keys pg-hide-sm'>
            Up/Down, Enter{pageStack.length > 1 ? ', Backspace' : ''}
            {embedded ? '' : ', Esc'}
          </span>
        </Frame>

        <div className='pg-sr-only' aria-live='polite' aria-atomic='true'>
          {activeItem
            ? `${activeItem.label}, ${activeItem.group}, ${safeActiveIndex + 1} of ${flatItems.length}`
            : 'No matching commands'}
        </div>
      </WindowContent>
    </Window>
  );

  if (embedded) {
    return windowNode;
  }

  return (
    <div
      ref={dialogRef}
      className='pg-backdrop'
      data-kind='cmdk'
      role='dialog'
      aria-modal='true'
      aria-labelledby={titleId}
    >
      {windowNode}
    </div>
  );
}

const PLAYGROUND_PAGES: CommandPage[] = [
  {
    id: 'themes',
    title: 'Themes (59)',
    pathSegment: 'Themes',
    placeholder: 'Filter 59 themes or categories...'
  },
  {
    id: 'components',
    title: `Catalog (${CATALOG_ITEMS.length})`,
    pathSegment: 'Components',
    placeholder: `Filter ${CATALOG_ITEMS.length} Kit95 components...`
  },
  {
    id: 'workbench',
    title: 'Workbench',
    pathSegment: 'Workbench',
    placeholder: 'Filter stress and accessibility...'
  }
];

export function CommandPalette({
  open,
  isActive,
  theme,
  activeThemeKey,
  reducedMotion,
  workbenchRtl,
  workbenchZoom200,
  workbenchStress,
  initialQuery,
  initialPageId = 'root',
  onClose,
  onNavigate,
  onSelectComponent,
  onOpenExample,
  onInspectComponent,
  onSelectTheme,
  onFireAlert,
  onOpenInspector,
  onToggleReducedMotion,
  onToggleRtl,
  onToggleZoom200,
  onChangeStress,
  onResetWorkbench,
  onReset
}: {
  open: boolean;
  isActive: boolean;
  theme: Theme;
  activeThemeKey: ThemeKey;
  reducedMotion: boolean;
  workbenchRtl: boolean;
  workbenchZoom200: boolean;
  workbenchStress: StressMode;
  initialQuery: string;
  initialPageId?: string;
  onClose: () => void;
  onNavigate: (view: ViewId) => void;
  onSelectComponent: (comp: WorkbenchComponentId) => void;
  onOpenExample: (id: ExampleId) => void;
  onInspectComponent: (name: string) => void;
  onSelectTheme: (key: ThemeKey) => void;
  onFireAlert: (kind: AlertKind) => void;
  onOpenInspector: () => void;
  onToggleReducedMotion: () => void;
  onToggleRtl: () => void;
  onToggleZoom200: () => void;
  onChangeStress: (mode: StressMode) => void;
  onResetWorkbench: () => void;
  onReset: () => void;
}) {
  const [recentIds, setRecentIds] = useState<string[]>([]);

  const handleExecute = useCallback((item: CommandItem) => {
    setRecentIds(prev =>
      [item.id, ...prev.filter(id => id !== item.id)].slice(0, 5)
    );
  }, []);

  const commands = useMemo<CommandItem[]>(() => {
    const navCommands: CommandItem[] = [
      {
        id: 'nav-workbench',
        label: 'Open Component workbench',
        group: 'Views',
        description: 'Live prop controls and generated JSX',
        keywords: ['props', 'stage', 'preview', 'code'],
        run: () => onNavigate('workbench')
      },
      {
        id: 'nav-examples',
        label: 'Open Working examples',
        group: 'Views',
        description: 'Dialogs, tray alerts, split pane, command palette',
        keywords: ['patterns', 'toast', 'modal', 'drawer', 'split'],
        run: () => onNavigate('examples')
      },
      {
        id: 'nav-adapters',
        label: 'Open Framework adapters',
        group: 'Views',
        description: 'Compare the Artwork app and copy its source',
        keywords: [
          'javascript',
          'html',
          'react',
          'angular',
          'vue',
          'svelte',
          'solid',
          'source'
        ],
        run: () => onNavigate('adapters')
      },
      {
        id: 'nav-catalog',
        label: 'Open Component catalog',
        group: 'Views',
        description: `Sortable table of ${CATALOG_ITEMS.length} exported components`,
        keywords: ['table', 'list', 'api', 'keyboard'],
        run: () => onNavigate('catalog')
      },
      {
        id: 'nav-themes',
        label: 'Open Theme studio',
        group: 'Views',
        description: '59 themes with WCAG 2.1 contrast checks',
        keywords: ['wcag', 'contrast', 'colors', 'palette', 'dark'],
        run: () => onNavigate('themes')
      },
      {
        id: 'nav-docs',
        label: 'Open Docs and setup',
        group: 'Views',
        description: 'Install snippets, font types, motion rules',
        keywords: ['install', 'setup', 'typescript', 'fonts', 'motion'],
        run: () => onNavigate('docs')
      }
    ];

    const directoryCommands: CommandItem[] = [
      {
        id: 'dir-themes',
        label: 'Browse all 59 themes',
        group: 'Directories',
        hint: '59 themes',
        keywords: ['theme', 'color', 'dark', 'classic', 'high contrast'],
        targetPageId: 'themes'
      },
      {
        id: 'dir-components',
        label: `Browse all ${CATALOG_ITEMS.length} catalog components`,
        group: 'Directories',
        hint: `${CATALOG_ITEMS.length} components`,
        keywords: ['catalog', 'component', 'inputs', 'layout'],
        targetPageId: 'components'
      },
      {
        id: 'dir-workbench',
        label: 'Workbench stress and accessibility',
        group: 'Directories',
        hint: '8 controls',
        keywords: ['rtl', 'zoom', 'a11y', 'worst case', 'empty', 'motion'],
        targetPageId: 'workbench'
      }
    ];

    const workbenchCompCommands: CommandItem[] = (
      [
        ['button', 'Button', ['click', 'primary', 'square', 'flat']],
        ['textInput', 'TextInput', ['input', 'textarea', 'field', 'form']],
        ['select', 'Select', ['dropdown', 'combobox', 'options']],
        ['progressBar', 'ProgressBar', ['loading', 'tile', 'percent']],
        ['tabs', 'Tabs', ['tab', 'panel', 'navigation']],
        ['choice', 'Checkbox and Radio', ['checkbox', 'radio', 'toggle']]
      ] as const
    ).map(([id, name, keywords]) => ({
      id: `comp-${id}`,
      label: `Inspect ${name} in Workbench`,
      group: 'Components',
      keywords: [...keywords],
      run: () => {
        onSelectComponent(id);
        onNavigate('workbench');
      }
    }));

    const catalogCommands: CommandItem[] = CATALOG_ITEMS.map(entry => ({
      id: `catalog-${entry.name.toLowerCase()}`,
      label: entry.name,
      group: entry.group,
      rootGroup: 'Catalog',
      pageId: 'components',
      showOnRoot: false,
      description: entry.keyProps,
      hint: entry.example
        ? 'Example'
        : entry.workbenchId
          ? 'Workbench'
          : 'Inspector',
      keywords: [entry.group.toLowerCase(), entry.keyboardModel.toLowerCase()],
      run: () => {
        if (entry.example) {
          onOpenExample(entry.example);
        } else if (entry.workbenchId) {
          onSelectComponent(entry.workbenchId);
          onNavigate('workbench');
        } else {
          onInspectComponent(entry.name);
        }
      }
    }));

    const actionCommands: CommandItem[] = [
      {
        id: 'act-inspector',
        label: 'Open Theme token inspector',
        group: 'Actions',
        hint: 'Drawer',
        keywords: ['tokens', 'drawer', 'css', 'colors'],
        run: () => onOpenInspector()
      },
      {
        id: 'act-reduced-motion',
        label: reducedMotion
          ? 'Disable reduced motion'
          : 'Enable reduced motion',
        group: 'Actions',
        hint: reducedMotion ? 'On' : 'Off',
        keywords: ['a11y', 'animation', 'accessibility', 'motion'],
        run: () => onToggleReducedMotion()
      },
      {
        id: 'act-alert-info',
        label: 'Send info tray alert',
        group: 'Actions',
        keywords: ['toast', 'notification', 'tray'],
        run: () => onFireAlert('info')
      },
      {
        id: 'act-alert-success',
        label: 'Send success tray alert',
        group: 'Actions',
        keywords: ['toast', 'notification', 'tray'],
        run: () => onFireAlert('success')
      },
      {
        id: 'act-reset',
        label: 'Reset playground state',
        group: 'Actions',
        hint: 'Defaults',
        keywords: ['clear', 'restore', 'defaults'],
        run: () => onReset()
      }
    ];

    const workbenchPageCommands: CommandItem[] = [
      ...(
        [
          ['demo', 'Demo', 'Default balanced fixture'],
          ['worst', 'Worst case', 'Long labels and narrow wrap stress'],
          ['empty', 'Empty', 'Zero-value and blank placeholder state'],
          ['many', '1,000 rows', 'Large option list stress test']
        ] as const
      ).map(([mode, label, description]) => ({
        id: `wb-stress-${mode}`,
        label: `Stress mode: ${label}`,
        group: 'Stress mode',
        rootGroup: 'Workbench',
        pageId: 'workbench',
        showOnRoot: false,
        description,
        ...(workbenchStress === mode && { hint: 'Active' }),
        keywords: ['stress', 'workbench', label.toLowerCase()],
        run: () => {
          onChangeStress(mode);
          onNavigate('workbench');
        }
      })),
      {
        id: 'wb-rtl',
        label: workbenchRtl
          ? 'Switch direction to LTR'
          : 'Switch direction to RTL',
        group: 'Accessibility',
        rootGroup: 'Workbench',
        pageId: 'workbench',
        showOnRoot: false,
        hint: workbenchRtl ? 'RTL' : 'LTR',
        keywords: ['rtl', 'ltr', 'bidi', 'direction', 'a11y'],
        run: () => {
          onToggleRtl();
          onNavigate('workbench');
        }
      },
      {
        id: 'wb-zoom',
        label: workbenchZoom200
          ? 'Reset stage zoom to 100%'
          : 'Set stage zoom to 200%',
        group: 'Accessibility',
        rootGroup: 'Workbench',
        pageId: 'workbench',
        showOnRoot: false,
        hint: workbenchZoom200 ? '200%' : '100%',
        keywords: ['zoom', 'magnify', 'wcag', 'a11y'],
        run: () => {
          onToggleZoom200();
          onNavigate('workbench');
        }
      },
      {
        id: 'wb-motion',
        label: reducedMotion
          ? 'Restore standard motion'
          : 'Enable reduced motion mode',
        group: 'Accessibility',
        rootGroup: 'Workbench',
        pageId: 'workbench',
        showOnRoot: false,
        hint: reducedMotion ? 'Reduced' : 'Standard',
        keywords: ['motion', 'animation', 'a11y'],
        run: () => onToggleReducedMotion()
      },
      {
        id: 'wb-reset',
        label: 'Reset all workbench settings',
        group: 'State',
        rootGroup: 'Workbench',
        pageId: 'workbench',
        showOnRoot: false,
        keywords: ['reset', 'defaults'],
        run: () => onResetWorkbench()
      }
    ];

    const themeCommands: CommandItem[] = THEME_ENTRIES.map(entry => ({
      id: `theme-${entry.key}`,
      label: `Switch theme: ${entry.label}`,
      group: entry.category,
      rootGroup: 'Featured themes',
      pageId: 'themes',
      showOnRoot: entry.featured,
      hint: entry.key === activeThemeKey ? 'Active' : entry.category,
      keywords: [
        'theme',
        entry.key.toLowerCase(),
        entry.category.toLowerCase()
      ],
      swatch: {
        header: entry.theme.headerBackground,
        material: entry.theme.material,
        desktop: entry.theme.desktopBackground
      },
      run: () => onSelectTheme(entry.key)
    }));

    return [
      ...navCommands,
      ...directoryCommands,
      ...workbenchCompCommands,
      ...actionCommands,
      ...themeCommands,
      ...catalogCommands,
      ...workbenchPageCommands
    ];
  }, [
    activeThemeKey,
    onChangeStress,
    onFireAlert,
    onOpenExample,
    onInspectComponent,
    onNavigate,
    onOpenInspector,
    onReset,
    onResetWorkbench,
    onSelectComponent,
    onSelectTheme,
    onToggleReducedMotion,
    onToggleRtl,
    onToggleZoom200,
    reducedMotion,
    workbenchRtl,
    workbenchStress,
    workbenchZoom200
  ]);

  return (
    <CommandPaletteDialog
      open={open}
      isActive={isActive}
      theme={theme}
      title='Run / Command'
      placeholder='Filter views, components, or themes...'
      inputAriaLabel='Filter commands'
      listboxAriaLabel='Available commands'
      initialQuery={initialQuery}
      initialPageId={initialPageId}
      pages={PLAYGROUND_PAGES}
      commands={commands}
      recentIds={recentIds}
      onClearRecent={() => setRecentIds([])}
      onClose={onClose}
      onExecute={handleExecute}
    />
  );
}
