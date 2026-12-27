export const TABS_CLASS_NAME = 'react95-tabs';
export const TAB_ROW_CLASS_NAME = 'react95-tab-row';
export const TAB_CLASS_NAME = 'react95-tab';
export const TAB_BODY_CLASS_NAME = 'react95-tab-body';

export const TABS_CLASS_NAMES = {
  list: TABS_CLASS_NAME,
  row: TAB_ROW_CLASS_NAME,
  tab: TAB_CLASS_NAME,
  panel: TAB_BODY_CLASS_NAME
} as const;

export type TabsOrientation = 'horizontal' | 'vertical';
export type TabsDirection = 'ltr' | 'rtl';

export const TABS_KEYBOARD_KEYS = [
  'Home',
  'End',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown'
] as const;

export type TabsKeyboardKey = (typeof TABS_KEYBOARD_KEYS)[number];

export type TabKeyEvent = Pick<
  KeyboardEvent,
  | 'target'
  | 'key'
  | 'altKey'
  | 'ctrlKey'
  | 'metaKey'
  | 'defaultPrevented'
  | 'preventDefault'
>;

export type TabDescriptor<T = unknown> = {
  readonly value: T;
  readonly disabled?: boolean;
  readonly ariaDisabled?: boolean | 'true' | 'false';
  readonly hidden?: boolean;
  readonly id?: string;
  readonly panelId?: string;
};

export type ResolvedTab<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly item: TItem;
  readonly value: T;
  readonly index: number;
  readonly rowIndex: number;
  readonly columnIndex: number;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly hidden: boolean;
  readonly enabled: boolean;
  readonly tabIndex: 0 | -1;
  readonly id?: string;
  readonly panelId?: string;
};

export type TabsRow<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly index: number;
  readonly tabs: readonly ResolvedTab<T, TItem>[];
  readonly hasSelected: boolean;
};

export type TabsStateOptions<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly items: readonly TItem[];
  readonly value?: T;
  readonly rows?: number;
  readonly orientation?: TabsOrientation;
  readonly idPrefix?: string;
};

export type TabsState<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly value: T | undefined;
  readonly rowCount: number;
  readonly isMultiRow: boolean;
  readonly orientation: TabsOrientation;
  readonly tabs: readonly ResolvedTab<T, TItem>[];
  readonly logicalRows: readonly TabsRow<T, TItem>[];
  readonly orderedRows: readonly TabsRow<T, TItem>[];
  readonly selectedTab: ResolvedTab<T, TItem> | undefined;
  readonly focusableTab: ResolvedTab<T, TItem> | undefined;
};

export type TabsClassOptions = {
  readonly styled?: boolean;
  readonly className?: string;
};

export type TabsListAttributes = {
  readonly role: 'tablist';
  readonly 'aria-orientation'?: 'vertical';
  readonly 'data-multi-row'?: 'true';
  readonly class?: string;
};

export type TabRowAttributes = {
  readonly 'data-row-index': string;
  readonly class?: string;
};

export type TabAttributeOptions = TabsClassOptions & {
  readonly nativeButton?: boolean;
  readonly nonButtonIntrinsic?: boolean;
  readonly href?: string;
  readonly type?: string;
};

export type TabAttributes = {
  readonly role: 'tab';
  readonly id?: string;
  readonly class?: string;
  readonly type?: string;
  readonly href?: string;
  readonly disabled?: boolean;
  readonly 'aria-disabled'?: 'true' | 'false';
  readonly 'aria-selected': 'true' | 'false';
  readonly 'aria-controls'?: string;
  readonly 'data-disabled'?: '';
  readonly hidden?: boolean;
  readonly tabindex: 0 | -1;
};

export type TabPanelAttributes = {
  readonly role: 'tabpanel';
  readonly id?: string;
  readonly 'aria-labelledby'?: string;
  readonly hidden?: boolean;
  readonly class?: string;
};

export type DomTabDescriptor = TabDescriptor<string> & {
  readonly element: HTMLElement;
};

export type TabsControllerOptions = {
  readonly value?: string;
  readonly rows?: number;
  readonly orientation?: TabsOrientation;
  readonly panels?: HTMLElement | Document | readonly HTMLElement[];
  readonly styled?: boolean;
  readonly onChange?: (value: string, tab: HTMLElement, event?: Event) => void;
};

export type TabsController = {
  readonly getValue: () => string | undefined;
  readonly getState: () => TabsState<string, DomTabDescriptor>;
  readonly select: (
    value: string,
    options?: { readonly focus?: boolean }
  ) => boolean;
  readonly sync: () => void;
  readonly destroy: () => void;
};

const ENABLED_TAB_SELECTOR =
  '[role="tab"]:not(:disabled, [aria-disabled="true"], [data-disabled=""], [data-disabled="true"], [hidden])';

const ROW_CONTAINER_SELECTOR =
  ':scope > [data-row-index], :scope > .react95-tab-row';

const activeFocusRestorers = new WeakMap<HTMLElement, () => void>();

function joinClassNames(
  ...parts: readonly (string | undefined | false)[]
): string | undefined {
  const joined = parts.filter(Boolean).join(' ');
  return joined.length > 0 ? joined : undefined;
}

function normalizeRowCount(rows: number | undefined): number {
  if (rows === undefined || !Number.isFinite(rows)) {
    return 1;
  }
  return Math.max(1, Math.floor(rows));
}

function splitIntoChunks<T>(items: readonly T[], parts: number): T[][] {
  const remaining = [...items];
  const result: T[][] = [];
  for (let i = parts; i > 0; i -= 1) {
    result.push(remaining.splice(0, Math.ceil(remaining.length / i)));
  }
  return result;
}

function isTabsKeyboardKey(key: string): key is TabsKeyboardKey {
  return (TABS_KEYBOARD_KEYS as readonly string[]).includes(key);
}

export function isTabDisabled(
  tab: Pick<TabDescriptor, 'disabled' | 'ariaDisabled'>
): boolean {
  return (
    Boolean(tab.disabled) ||
    tab.ariaDisabled === true ||
    tab.ariaDisabled === 'true'
  );
}

export function isTabEnabled(
  tab: Pick<TabDescriptor, 'disabled' | 'ariaDisabled' | 'hidden'>
): boolean {
  return !isTabDisabled(tab) && !tab.hidden;
}

export function createTabsState<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
>(options: TabsStateOptions<T, TItem>): TabsState<T, TItem> {
  const rowCount = normalizeRowCount(options.rows);
  const orientation: TabsOrientation = options.orientation ?? 'horizontal';
  const { items, value, idPrefix } = options;

  const preliminary = items.map((item, index) => {
    const disabled = isTabDisabled(item);
    const hidden = Boolean(item.hidden);
    const enabled = !disabled && !hidden;
    const selected = item.value === value;
    const id = item.id ?? (idPrefix ? `${idPrefix}-tab-${index}` : undefined);
    const panelId =
      item.panelId ?? (idPrefix ? `${idPrefix}-panel-${index}` : undefined);
    return {
      item,
      value: item.value,
      index,
      selected,
      disabled,
      hidden,
      enabled,
      id,
      panelId
    };
  });

  const focusablePreliminary =
    preliminary.find(tab => tab.enabled && tab.selected) ??
    preliminary.find(tab => tab.enabled);

  const chunked = splitIntoChunks(preliminary, rowCount);
  const flatTabs: ResolvedTab<T, TItem>[] = [];
  const logicalRows: TabsRow<T, TItem>[] = chunked.map((chunk, rowIndex) => {
    const rowTabs: ResolvedTab<T, TItem>[] = chunk.map((entry, columnIndex) => {
      const resolved: ResolvedTab<T, TItem> = {
        ...entry,
        rowIndex,
        columnIndex,
        tabIndex: entry === focusablePreliminary ? 0 : -1
      };
      flatTabs.push(resolved);
      return resolved;
    });

    return {
      index: rowIndex,
      tabs: rowTabs,
      hasSelected: rowTabs.some(tab => tab.selected)
    };
  });

  const orderedRows = [...logicalRows];
  const selectedRowIndex = orderedRows.findIndex(row => row.hasSelected);
  if (selectedRowIndex >= 0) {
    const [selectedRow] = orderedRows.splice(selectedRowIndex, 1);
    if (selectedRow) {
      orderedRows.push(selectedRow);
    }
  }

  const selectedTab = flatTabs.find(tab => tab.selected);
  const focusableTab = flatTabs.find(tab => tab.tabIndex === 0);

  return {
    value,
    rowCount,
    isMultiRow: rowCount > 1,
    orientation,
    tabs: flatTabs,
    logicalRows,
    orderedRows,
    selectedTab,
    focusableTab
  };
}

export function resolveNextTab<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
>(
  state: TabsState<T, TItem>,
  currentValue: T,
  key: string,
  options?: { readonly direction?: TabsDirection }
): ResolvedTab<T, TItem> | undefined {
  if (!isTabsKeyboardKey(key)) {
    return undefined;
  }

  const enabledRows = state.logicalRows
    .map(row => row.tabs.filter(tab => tab.enabled))
    .filter(row => row.length > 0);
  const enabledTabs = enabledRows.flat();
  const currentIndex = enabledTabs.findIndex(tab => tab.value === currentValue);
  if (currentIndex < 0) {
    return undefined;
  }

  const direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  const vertical = key === 'ArrowUp' || key === 'ArrowDown';

  if (key === 'Home') {
    return enabledTabs[0];
  }
  if (key === 'End') {
    return enabledTabs.at(-1);
  }
  if (vertical && enabledRows.length > 1) {
    const rowIndex = enabledRows.findIndex(row =>
      row.some(tab => tab.value === currentValue)
    );
    const currentRow = enabledRows[rowIndex];
    const column =
      currentRow?.findIndex(tab => tab.value === currentValue) ?? 0;
    const adjacent = enabledRows.at(
      (rowIndex + direction) % enabledRows.length
    );
    return adjacent?.[column] ?? adjacent?.at(-1);
  }
  if (vertical && state.orientation !== 'vertical') {
    return undefined;
  }

  const rtl = !vertical && options?.direction === 'rtl';
  return enabledTabs.at(
    (currentIndex + (rtl ? -direction : direction)) % enabledTabs.length
  );
}

export function getTabsListAttributes(
  state: Pick<TabsState, 'isMultiRow' | 'orientation'>,
  options?: TabsClassOptions
): TabsListAttributes {
  return {
    role: 'tablist',
    ...(state.orientation === 'vertical'
      ? { 'aria-orientation': 'vertical' as const }
      : {}),
    ...(state.isMultiRow ? { 'data-multi-row': 'true' as const } : {}),
    ...(joinClassNames(
      options?.styled ? TABS_CLASS_NAME : undefined,
      options?.className
    )
      ? {
          class: joinClassNames(
            options?.styled ? TABS_CLASS_NAME : undefined,
            options?.className
          )
        }
      : {})
  };
}

export function getTabRowAttributes(
  row: Pick<TabsRow, 'index'>,
  options?: TabsClassOptions
): TabRowAttributes {
  const className = joinClassNames(
    options?.styled ? TAB_ROW_CLASS_NAME : undefined,
    options?.className
  );
  return {
    'data-row-index': String(row.index),
    ...(className ? { class: className } : {})
  };
}

export function getTabAttributes(
  tab: Pick<
    ResolvedTab,
    'selected' | 'disabled' | 'hidden' | 'tabIndex' | 'id' | 'panelId'
  > & {
    readonly item?: Partial<TabDescriptor>;
  },
  options?: TabAttributeOptions
): TabAttributes {
  const nativeButton = options?.nativeButton ?? true;
  const nonButtonIntrinsic = options?.nonButtonIntrinsic ?? false;
  const rawDisabled =
    tab.item !== undefined ? Boolean(tab.item.disabled) : tab.disabled;
  const rawAriaDisabled = tab.item?.ariaDisabled;
  const isDisabled = tab.disabled;
  const resolvedAriaDisabled =
    rawAriaDisabled !== undefined
      ? rawAriaDisabled === true || rawAriaDisabled === 'true'
        ? 'true'
        : 'false'
      : !nativeButton && rawDisabled
        ? 'true'
        : undefined;
  const className = joinClassNames(
    options?.styled ? TAB_CLASS_NAME : undefined,
    options?.className
  );
  const type = nativeButton ? (options?.type ?? 'button') : options?.type;
  const href = isDisabled ? undefined : options?.href;
  const disabledAttr = nonButtonIntrinsic
    ? undefined
    : rawDisabled || undefined;

  return {
    role: 'tab',
    ...(tab.id !== undefined ? { id: tab.id } : {}),
    ...(className ? { class: className } : {}),
    ...(type !== undefined ? { type } : {}),
    ...(href !== undefined ? { href } : {}),
    ...(disabledAttr !== undefined ? { disabled: disabledAttr } : {}),
    ...(resolvedAriaDisabled !== undefined
      ? { 'aria-disabled': resolvedAriaDisabled }
      : {}),
    'aria-selected': tab.selected ? 'true' : 'false',
    ...(tab.panelId !== undefined ? { 'aria-controls': tab.panelId } : {}),
    ...(rawDisabled ? { 'data-disabled': '' as const } : {}),
    ...(tab.hidden ? { hidden: true } : {}),
    tabindex: tab.tabIndex
  };
}

export function getTabPanelAttributes(
  tab: Pick<ResolvedTab, 'selected' | 'id' | 'panelId'>,
  options?: TabsClassOptions
): TabPanelAttributes {
  const className = joinClassNames(
    options?.styled ? TAB_BODY_CLASS_NAME : undefined,
    options?.className
  );
  return {
    role: 'tabpanel',
    ...(tab.panelId !== undefined ? { id: tab.panelId } : {}),
    ...(tab.id !== undefined ? { 'aria-labelledby': tab.id } : {}),
    ...(!tab.selected ? { hidden: true } : {}),
    ...(className ? { class: className } : {})
  };
}

function getRowSortIndex(row: HTMLElement, fallbackIndex: number): number {
  const raw = row.dataset.rowIndex;
  if (raw === undefined || raw === '') {
    return fallbackIndex;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallbackIndex;
}

function collectDomTabRows(list: HTMLElement): HTMLElement[][] {
  const rowElements = Array.from(
    list.querySelectorAll<HTMLElement>(ROW_CONTAINER_SELECTOR)
  );

  if (rowElements.length > 0) {
    return rowElements
      .map((row, domIndex) => ({
        row,
        sortIndex: getRowSortIndex(row, domIndex),
        domIndex
      }))
      .sort((a, b) => a.sortIndex - b.sortIndex || a.domIndex - b.domIndex)
      .map(({ row }) =>
        Array.from(
          row.querySelectorAll<HTMLElement>(ENABLED_TAB_SELECTOR)
        ).filter(tab => tab.closest('[role="tablist"]') === list)
      )
      .filter(tabs => tabs.length > 0);
  }

  const flatTabs = Array.from(
    list.querySelectorAll<HTMLElement>(ENABLED_TAB_SELECTOR)
  ).filter(tab => tab.closest('[role="tablist"]') === list);

  return flatTabs.length > 0 ? [flatTabs] : [];
}

function isFocusDropped(doc: Document): boolean {
  const active = doc.activeElement;
  return (
    active === null || active === doc.body || active === doc.documentElement
  );
}

function resolveFocusTarget(
  list: HTMLElement,
  preferred: HTMLElement,
  tabId: string | null,
  tabValue: string | null
): HTMLElement | null {
  if (preferred.isConnected && preferred.closest('[role="tablist"]') === list) {
    return preferred;
  }
  if (tabId) {
    const byId = list.ownerDocument.getElementById(tabId);
    if (
      byId instanceof HTMLElement &&
      byId.matches(ENABLED_TAB_SELECTOR) &&
      byId.closest('[role="tablist"]') === list
    ) {
      return byId;
    }
  }
  if (tabValue !== null) {
    const byValue = Array.from(
      list.querySelectorAll<HTMLElement>(ENABLED_TAB_SELECTOR)
    ).find(
      tab =>
        tab.closest('[role="tablist"]') === list &&
        tab.dataset.tabValue === tabValue
    );
    if (byValue) {
      return byValue;
    }
  }
  const selected = Array.from(
    list.querySelectorAll<HTMLElement>(ENABLED_TAB_SELECTOR)
  ).find(
    tab =>
      tab.closest('[role="tablist"]') === list &&
      tab.getAttribute('aria-selected') === 'true'
  );
  return selected ?? null;
}

export function preserveTabFocus(
  list: HTMLElement,
  target: HTMLElement,
  triggerEvent?: unknown
): () => void {
  activeFocusRestorers.get(list)?.();

  const doc = list.ownerDocument;
  const tabId = target.id || null;
  const tabValue = target.dataset.tabValue ?? null;
  let cleaned = false;
  let observer: MutationObserver | undefined;
  let rafId: number | undefined;

  const cleanup = () => {
    if (cleaned) {
      return;
    }
    cleaned = true;
    observer?.disconnect();
    if (rafId !== undefined && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    doc.removeEventListener('pointerdown', onUserInteraction, true);
    doc.removeEventListener('keydown', onUserInteraction, true);
    if (activeFocusRestorers.get(list) === cleanup) {
      activeFocusRestorers.delete(list);
    }
  };

  const onUserInteraction = (event: Event) => {
    if (event === triggerEvent) {
      return;
    }
    cleanup();
  };

  const restoreIfDropped = () => {
    if (cleaned) {
      return;
    }
    if (!list.isConnected) {
      cleanup();
      return;
    }
    if (isFocusDropped(doc)) {
      const candidate = resolveFocusTarget(list, target, tabId, tabValue);
      if (candidate) {
        candidate.focus();
        scrollTabIntoView(candidate);
      }
    }
  };

  if (typeof MutationObserver === 'function') {
    observer = new MutationObserver(() => {
      restoreIfDropped();
    });
    observer.observe(list, { childList: true, subtree: true });
  }

  doc.addEventListener('pointerdown', onUserInteraction, true);
  doc.addEventListener('keydown', onUserInteraction, true);

  activeFocusRestorers.set(list, cleanup);

  queueMicrotask(() => {
    restoreIfDropped();
    if (!cleaned && list.isConnected) {
      const current = resolveFocusTarget(list, target, tabId, tabValue);
      if (current) {
        scrollTabIntoView(current);
      }
    }
  });

  if (typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(() => {
      restoreIfDropped();
      cleanup();
    });
  } else {
    queueMicrotask(() => {
      cleanup();
    });
  }

  return cleanup;
}

export function handleTabKeyDown(event: TabKeyEvent): HTMLElement | undefined {
  const { key, target, altKey, ctrlKey, metaKey, defaultPrevented } = event;
  if (
    !isTabsKeyboardKey(key) ||
    defaultPrevented ||
    altKey ||
    ctrlKey ||
    metaKey ||
    !(target instanceof HTMLElement)
  ) {
    return undefined;
  }

  const list = target.closest<HTMLElement>('[role="tablist"]');
  if (!list || !target.matches('[role="tab"]')) {
    return undefined;
  }

  const rows = collectDomTabRows(list);
  const tabs = rows.flat();
  const index = tabs.indexOf(target);
  if (index < 0) {
    return undefined;
  }

  const direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  const vertical = key === 'ArrowUp' || key === 'ArrowDown';
  let next: HTMLElement | undefined;

  if (key === 'Home') {
    [next] = tabs;
  } else if (key === 'End') {
    next = tabs.at(-1);
  } else if (vertical && rows.length > 1) {
    const row = rows.findIndex(items => items.includes(target));
    const adjacent = rows.at((row + direction) % rows.length);
    const column = rows[row]?.indexOf(target) ?? 0;
    next = adjacent?.[column] ?? adjacent?.at(-1);
  } else {
    if (vertical && list.getAttribute('aria-orientation') !== 'vertical') {
      return undefined;
    }
    const rtl = !vertical && getComputedStyle(list).direction === 'rtl';
    next = tabs.at((index + (rtl ? -direction : direction)) % tabs.length);
  }

  event.preventDefault();
  if (next && next !== target) {
    preserveTabFocus(list, next, event);
    next.focus();
    next.click();
    if (isFocusDropped(list.ownerDocument)) {
      const candidate = resolveFocusTarget(
        list,
        next,
        next.id || null,
        next.dataset.tabValue ?? null
      );
      candidate?.focus();
    }
    return next;
  }

  return undefined;
}

function isDomElementDisabled(
  el: HTMLElement,
  managedAriaDisabled?: ReadonlySet<HTMLElement>
): {
  readonly disabled: boolean;
  readonly ariaDisabled: 'true' | 'false' | undefined;
} {
  const nativeDisabled = el.hasAttribute('disabled');
  const dataDisabled =
    el.getAttribute('data-disabled') === '' ||
    el.getAttribute('data-disabled') === 'true';
  const ariaAttr = el.getAttribute('aria-disabled');
  const ariaDisabled =
    ariaAttr === 'true' && managedAriaDisabled?.has(el)
      ? undefined
      : ariaAttr === 'true' || ariaAttr === 'false'
        ? ariaAttr
        : undefined;
  return {
    disabled: nativeDisabled || dataDisabled,
    ariaDisabled
  };
}

function collectDomTabDescriptors(
  list: HTMLElement,
  managedAriaDisabled?: ReadonlySet<HTMLElement>
): DomTabDescriptor[] {
  const rowElements = Array.from(
    list.querySelectorAll<HTMLElement>(ROW_CONTAINER_SELECTOR)
  );
  const allOwnedTabs = Array.from(
    list.querySelectorAll<HTMLElement>('[role="tab"]')
  ).filter(tab => tab.closest('[role="tablist"]') === list);

  let rawTabs: HTMLElement[];
  if (rowElements.length > 0) {
    const groupedTabs = rowElements
      .map((row, domIndex) => ({
        row,
        sortIndex: getRowSortIndex(row, domIndex),
        domIndex
      }))
      .sort((a, b) => a.sortIndex - b.sortIndex || a.domIndex - b.domIndex)
      .flatMap(({ row }) =>
        Array.from(row.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
          tab => tab.closest('[role="tablist"]') === list
        )
      );
    const groupedSet = new Set(groupedTabs);
    const ungroupedTabs = allOwnedTabs.filter(tab => !groupedSet.has(tab));
    rawTabs = [...groupedTabs, ...ungroupedTabs];
  } else {
    rawTabs = allOwnedTabs;
  }

  return rawTabs.map((element, index) => {
    const { disabled, ariaDisabled } = isDomElementDisabled(
      element,
      managedAriaDisabled
    );
    const value = element.dataset.tabValue ?? (element.id || String(index));
    return {
      element,
      value,
      disabled,
      ariaDisabled,
      hidden: Boolean(element.hidden),
      id: element.id || undefined,
      panelId: element.getAttribute('aria-controls') ?? undefined
    };
  });
}

function scrollTabIntoView(element: Element) {
  if (
    typeof (element as { scrollIntoView?: unknown }).scrollIntoView ===
    'function'
  ) {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function isHtmlElementArray(
  value: TabsControllerOptions['panels']
): value is readonly HTMLElement[] {
  return Array.isArray(value);
}

function resolvePanelsMap(
  list: HTMLElement,
  tabs: readonly DomTabDescriptor[],
  panelsOption: TabsControllerOptions['panels']
): Map<string, HTMLElement> {
  const map = new Map<string, HTMLElement>();
  const doc = list.ownerDocument;
  const tabValues = new Set(tabs.map(tab => tab.value));

  // Prefer explicit aria-controls ID links first.
  for (const tab of tabs) {
    if (tab.panelId) {
      const byId = doc.getElementById(tab.panelId);
      if (byId instanceof HTMLElement) {
        map.set(tab.value, byId);
      }
    }
  }

  let panelElements: HTMLElement[];
  const claimedByOtherLists = new Set<string>();

  if (isHtmlElementArray(panelsOption)) {
    panelElements = [...panelsOption];
  } else if (
    panelsOption instanceof HTMLElement ||
    panelsOption instanceof Document
  ) {
    panelElements = Array.from(
      panelsOption.querySelectorAll<HTMLElement>(
        '[role="tabpanel"], [data-tab-panel]'
      )
    );
  } else if (list.parentElement) {
    const parent = list.parentElement;
    for (const tabEl of Array.from(
      parent.querySelectorAll<HTMLElement>('[role="tab"][aria-controls]')
    )) {
      if (tabEl.closest('[role="tablist"]') !== list) {
        const controlledId = tabEl.getAttribute('aria-controls');
        if (controlledId) {
          claimedByOtherLists.add(controlledId);
        }
      }
    }
    panelElements = Array.from(
      parent.querySelectorAll<HTMLElement>('[data-tab-panel]')
    );
  } else {
    panelElements = [];
  }

  for (const panel of panelElements) {
    const panelValue = panel.dataset.tabPanel;
    if (
      panelValue === undefined ||
      !tabValues.has(panelValue) ||
      map.has(panelValue)
    ) {
      continue;
    }
    if (panel.id && claimedByOtherLists.has(panel.id)) {
      continue;
    }
    map.set(panelValue, panel);
  }

  return map;
}

export function createTabsController(
  tablist: HTMLElement,
  options: TabsControllerOptions = {}
): TabsController {
  const doc = tablist.ownerDocument;
  tablist.setAttribute('role', 'tablist');
  const managedAriaDisabled = new Set<HTMLElement>();
  const managedPanels = new Set<HTMLElement>();
  const savedHrefs = new Map<HTMLElement, string>();
  const rowsOption =
    options.rows ??
    (tablist.dataset.rows ? Number(tablist.dataset.rows) : undefined);
  const orientation: TabsOrientation =
    options.orientation ??
    (tablist.getAttribute('aria-orientation') === 'vertical'
      ? 'vertical'
      : 'horizontal');

  const initialDescriptors = collectDomTabDescriptors(
    tablist,
    managedAriaDisabled
  );
  let currentValue: string | undefined =
    options.value ??
    initialDescriptors.find(
      descriptor => descriptor.element.getAttribute('aria-selected') === 'true'
    )?.value ??
    initialDescriptors.find(descriptor => isTabEnabled(descriptor))?.value;

  let currentState: TabsState<string, DomTabDescriptor> = createTabsState({
    items: initialDescriptors,
    value: currentValue,
    rows: rowsOption,
    orientation
  });

  const shouldStyle = () =>
    options.styled === true || tablist.classList.contains(TABS_CLASS_NAME);

  const syncDom = () => {
    const descriptors = collectDomTabDescriptors(tablist, managedAriaDisabled);
    if (
      currentValue === undefined ||
      !descriptors.some(descriptor => descriptor.value === currentValue)
    ) {
      currentValue = descriptors.find(descriptor =>
        isTabEnabled(descriptor)
      )?.value;
    }

    currentState = createTabsState({
      items: descriptors,
      value: currentValue,
      rows: rowsOption,
      orientation
    });

    const styled = shouldStyle();
    tablist.setAttribute('role', 'tablist');
    if (currentState.orientation === 'vertical') {
      tablist.setAttribute('aria-orientation', 'vertical');
    } else {
      tablist.removeAttribute('aria-orientation');
    }
    if (currentState.isMultiRow) {
      tablist.setAttribute('data-multi-row', 'true');
    } else {
      tablist.removeAttribute('data-multi-row');
    }
    if (options.styled) {
      tablist.classList.add(TABS_CLASS_NAME);
    }

    const existingRows = Array.from(
      tablist.querySelectorAll<HTMLElement>(ROW_CONTAINER_SELECTOR)
    );
    const activeBefore =
      doc.activeElement instanceof HTMLElement &&
      tablist.contains(doc.activeElement)
        ? doc.activeElement
        : null;

    if (currentState.isMultiRow || existingRows.length > 0) {
      const rowByIndex = new Map<number, HTMLElement>();
      existingRows.forEach((row, domIndex) => {
        rowByIndex.set(getRowSortIndex(row, domIndex), row);
      });

      const nextRowNodes: HTMLElement[] = [];
      for (const row of currentState.orderedRows) {
        const rowEl = rowByIndex.get(row.index) ?? doc.createElement('div');
        rowEl.dataset.rowIndex = String(row.index);
        if (styled) {
          rowEl.classList.add(TAB_ROW_CLASS_NAME);
        }
        for (let colIndex = 0; colIndex < row.tabs.length; colIndex += 1) {
          const tab = row.tabs[colIndex];
          if (!tab) continue;
          const currentAtPos = rowEl.children[colIndex] ?? null;
          if (currentAtPos !== tab.item.element) {
            rowEl.insertBefore(tab.item.element, currentAtPos);
          }
        }
        nextRowNodes.push(rowEl);
      }

      for (const existing of existingRows) {
        if (!nextRowNodes.includes(existing)) {
          existing.remove();
        }
      }

      for (let i = 0; i < nextRowNodes.length; i += 1) {
        const node = nextRowNodes[i];
        if (!node) continue;
        const currentAtPos = tablist.children[i] ?? null;
        if (currentAtPos !== node) {
          tablist.insertBefore(node, currentAtPos);
        }
      }

      if (activeBefore && activeBefore.isConnected && isFocusDropped(doc)) {
        activeBefore.focus();
      }
    }

    const panels = resolvePanelsMap(tablist, descriptors, options.panels);
    const activePanels = new Set<HTMLElement>();
    for (const tab of currentState.tabs) {
      if (tab.selected) {
        const panel = panels.get(tab.value);
        if (panel) {
          activePanels.add(panel);
        }
      }
    }

    for (const tab of currentState.tabs) {
      const el = tab.item.element;
      const isNativeButton = el.tagName === 'BUTTON';
      const attrs = getTabAttributes(tab, {
        nativeButton: isNativeButton,
        nonButtonIntrinsic: !isNativeButton,
        type: isNativeButton
          ? (el.getAttribute('type') ?? 'button')
          : undefined,
        styled: options.styled
      });

      el.setAttribute('role', attrs.role);
      el.setAttribute('aria-selected', attrs['aria-selected']);
      el.tabIndex = attrs.tabindex;
      if (isNativeButton && attrs.type) {
        el.setAttribute('type', attrs.type);
      }
      if (attrs['aria-disabled'] !== undefined) {
        if (!isNativeButton && tab.item.ariaDisabled === undefined) {
          managedAriaDisabled.add(el);
        }
        el.setAttribute('aria-disabled', attrs['aria-disabled']);
      } else if (managedAriaDisabled.has(el)) {
        el.removeAttribute('aria-disabled');
        managedAriaDisabled.delete(el);
      }
      if (el.tagName === 'A') {
        if (tab.disabled) {
          const currentHref = el.getAttribute('href');
          if (currentHref !== null) {
            savedHrefs.set(el, currentHref);
            el.removeAttribute('href');
          }
        } else {
          const restoredHref = savedHrefs.get(el);
          if (restoredHref !== undefined) {
            if (!el.hasAttribute('href')) {
              el.setAttribute('href', restoredHref);
            }
            savedHrefs.delete(el);
          }
        }
      }
      if (options.styled) {
        el.classList.add(TAB_CLASS_NAME);
      }

      const panel = panels.get(tab.value);
      if (panel) {
        managedPanels.add(panel);
        panel.setAttribute('role', 'tabpanel');
        panel.hidden = !activePanels.has(panel);
        if (el.id && (tab.selected || !panel.hasAttribute('aria-labelledby'))) {
          panel.setAttribute('aria-labelledby', el.id);
        }
        if (panel.id && !el.hasAttribute('aria-controls')) {
          el.setAttribute('aria-controls', panel.id);
        }
        if (options.styled) {
          panel.classList.add(TAB_BODY_CLASS_NAME);
        }
      }
    }

    const currentPanels = new Set(panels.values());
    for (const panel of managedPanels) {
      if (!currentPanels.has(panel)) {
        if (!activePanels.has(panel)) {
          panel.hidden = true;
        }
        managedPanels.delete(panel);
      } else if (!activePanels.has(panel)) {
        panel.hidden = true;
      }
    }

    const currentTabElements = new Set(
      descriptors.map(descriptor => descriptor.element)
    );
    for (const el of managedAriaDisabled) {
      if (!currentTabElements.has(el)) {
        if (el.getAttribute('aria-disabled') === 'true') {
          el.removeAttribute('aria-disabled');
        }
        managedAriaDisabled.delete(el);
      }
    }
    for (const [el, href] of savedHrefs) {
      if (!currentTabElements.has(el)) {
        if (!el.hasAttribute('href')) {
          el.setAttribute('href', href);
        }
        savedHrefs.delete(el);
      }
    }
  };

  const select = (
    value: string,
    selectOptions?: { readonly focus?: boolean },
    event?: Event
  ): boolean => {
    const targetTab = currentState.tabs.find(tab => tab.value === value);
    if (!targetTab?.enabled) {
      return false;
    }
    const changed = currentValue !== value;
    currentValue = value;
    syncDom();
    if (selectOptions?.focus) {
      targetTab.item.element.focus();
    }
    if (changed) {
      options.onChange?.(value, targetTab.item.element, event);
    }
    return true;
  };

  const findOwnedTab = (
    eventTarget: EventTarget | null
  ): HTMLElement | null => {
    if (!(eventTarget instanceof Element)) {
      return null;
    }
    const tab = eventTarget.closest<HTMLElement>('[role="tab"]');
    if (
      !(tab instanceof HTMLElement) ||
      tab.closest('[role="tablist"]') !== tablist
    ) {
      return null;
    }
    return tab;
  };

  const onMouseDown = (event: MouseEvent) => {
    const tabEl = findOwnedTab(event.target);
    if (!tabEl) return;
    const match = currentState.tabs.find(tab => tab.item.element === tabEl);
    if (match?.disabled) {
      event.preventDefault();
    }
  };

  const onClick = (event: MouseEvent) => {
    const tabEl = findOwnedTab(event.target);
    if (!tabEl) return;
    const match = currentState.tabs.find(tab => tab.item.element === tabEl);
    if (!match) return;
    if (match.disabled) {
      event.preventDefault();
      return;
    }
    select(match.value, undefined, event);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (
      !(event.target instanceof Element) ||
      event.target.closest('[role="tablist"]') !== tablist
    ) {
      return;
    }
    handleTabKeyDown(event);
  };

  tablist.addEventListener('mousedown', onMouseDown);
  tablist.addEventListener('click', onClick);
  tablist.addEventListener('keydown', onKeyDown);

  syncDom();

  return {
    getValue: () => currentValue,
    getState: () => currentState,
    select: (value, selectOptions) => select(value, selectOptions),
    sync: syncDom,
    destroy: () => {
      tablist.removeEventListener('mousedown', onMouseDown);
      tablist.removeEventListener('click', onClick);
      tablist.removeEventListener('keydown', onKeyDown);
      activeFocusRestorers.get(tablist)?.();
      for (const el of managedAriaDisabled) {
        if (el.getAttribute('aria-disabled') === 'true') {
          el.removeAttribute('aria-disabled');
        }
      }
      managedAriaDisabled.clear();
      for (const [el, href] of savedHrefs) {
        if (!el.hasAttribute('href')) {
          el.setAttribute('href', href);
        }
      }
      savedHrefs.clear();
      managedPanels.clear();
    }
  };
}
