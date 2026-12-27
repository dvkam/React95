import {
  getTabControlAttributes,
  isTabDisabled,
  isTabEnabled,
  mapTabRows
} from './layout';

export { isTabDisabled, isTabEnabled };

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

const keyboardKeys: readonly string[] = TABS_KEYBOARD_KEYS;

export function createTabsState<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
>(options: TabsStateOptions<T, TItem>): TabsState<T, TItem> {
  const {
    items,
    value,
    rows = 1,
    idPrefix,
    orientation = 'horizontal'
  } = options;
  const tabs: ResolvedTab<T, TItem>[] = [];
  const { logicalRows, orderedRows } = mapTabRows(
    items,
    value,
    rows,
    (item, selected, tabIndex, rowIndex, columnIndex) => {
      const index = tabs.length;
      const disabled = isTabDisabled(item);
      const hidden = Boolean(item.hidden);
      const id = item.id ?? (idPrefix ? `${idPrefix}-tab-${index}` : undefined);
      const panelId =
        item.panelId ?? (idPrefix ? `${idPrefix}-panel-${index}` : undefined);
      const tab = {
        item,
        value: item.value,
        index,
        rowIndex,
        columnIndex,
        selected,
        tabIndex,
        disabled,
        hidden,
        enabled: !disabled && !hidden,
        ...(id !== undefined && { id }),
        ...(panelId !== undefined && { panelId })
      };
      tabs.push(tab);
      return tab;
    }
  );
  return {
    value,
    rowCount: logicalRows.length,
    isMultiRow: logicalRows.length > 1,
    orientation,
    tabs,
    logicalRows,
    orderedRows,
    selectedTab: tabs.find(tab => tab.selected),
    focusableTab: tabs.find(tab => tab.tabIndex === 0)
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
  if (!keyboardKeys.includes(key)) {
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
  const className = joinClassNames(
    options?.styled ? TABS_CLASS_NAME : undefined,
    options?.className
  );
  return {
    role: 'tablist',
    ...(state.orientation === 'vertical'
      ? { 'aria-orientation': 'vertical' as const }
      : {}),
    ...(state.isMultiRow ? { 'data-multi-row': 'true' as const } : {}),
    ...(className ? { class: className } : {})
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
  const control = getTabControlAttributes(
    {
      disabled: tab.item ? Boolean(tab.item.disabled) : tab.disabled,
      ariaDisabled: tab.item?.ariaDisabled,
      type: options?.type,
      href: options?.href
    },
    tab.selected,
    tab.disabled,
    options?.nativeButton ?? true,
    options?.nonButtonIntrinsic ?? false
  );
  const className = joinClassNames(
    options?.styled ? TAB_CLASS_NAME : undefined,
    options?.className
  );

  return {
    role: 'tab',
    ...(tab.id !== undefined ? { id: tab.id } : {}),
    ...(className ? { class: className } : {}),
    ...(control.type !== undefined ? { type: control.type } : {}),
    ...(control.href !== undefined ? { href: control.href } : {}),
    ...(control.disabled ? { disabled: true } : {}),
    ...(control['aria-disabled']
      ? { 'aria-disabled': control['aria-disabled'] }
      : {}),
    'aria-selected': control['aria-selected'],
    ...(tab.panelId !== undefined ? { 'aria-controls': tab.panelId } : {}),
    ...(control['data-disabled'] !== undefined ? { 'data-disabled': '' } : {}),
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
  const index = Number(row.dataset['rowIndex'] || fallbackIndex);
  return Number.isFinite(index) ? index : fallbackIndex;
}

function ownedTabs(
  list: HTMLElement,
  container = list,
  selector = ENABLED_TAB_SELECTOR
) {
  return [...container.querySelectorAll<HTMLElement>(selector)].filter(
    tab => tab.closest('[role="tablist"]') === list
  );
}

function collectDomTabRows(list: HTMLElement, selector = ENABLED_TAB_SELECTOR) {
  const rows = Array.from(
    list.querySelectorAll<HTMLElement>(ROW_CONTAINER_SELECTOR),
    (row, index) => ({
      index: getRowSortIndex(row, index),
      tabs: ownedTabs(list, row, selector)
    })
  );
  return rows.length
    ? rows
        .sort((a, b) => a.index - b.index)
        .map(row => row.tabs)
        .filter(row => row.length)
    : [ownedTabs(list, list, selector)];
}

function scrollTabIntoView(element: Element) {
  if (
    typeof (element as { scrollIntoView?: unknown }).scrollIntoView ===
    'function'
  ) {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function isHtmlElementArray(value: unknown): value is readonly HTMLElement[] {
  return Array.isArray(value);
}

function isFocusDropped(doc: Document): boolean {
  const active = doc.activeElement;
  return !active || active === doc.body || active === doc.documentElement;
}

export function preserveTabFocus(
  list: HTMLElement,
  target: HTMLElement,
  triggerEvent?: unknown
): () => void {
  return watchTabFocus(list, target, triggerEvent);
}

function watchTabFocus(
  list: HTMLElement,
  target: HTMLElement,
  triggerEvent: unknown,
  activate = false
) {
  activeFocusRestorers.get(list)?.();
  const doc = list.ownerDocument;
  const {
    id,
    dataset: { tabValue }
  } = target;
  const controller = new AbortController();
  const { signal } = controller;

  function resolveTarget() {
    if (target.closest('[role="tablist"]') === list) return target;
    const tabs = ownedTabs(list);
    return (
      (id && tabs.find(tab => tab.id === id)) ||
      (tabValue !== undefined &&
        tabs.find(tab => tab.dataset['tabValue'] === tabValue)) ||
      tabs.find(tab => tab.matches('[aria-selected="true"]'))
    );
  }

  function restore(scroll = false) {
    if (signal.aborted) return;
    if (!list.isConnected) {
      cleanup();
      return;
    }
    const dropped = isFocusDropped(doc);
    if (dropped || scroll) {
      const tab = resolveTarget();
      if (dropped) tab?.focus();
      if (tab) scrollTabIntoView(tab);
    }
  }

  function cleanup() {
    if (signal.aborted) return;
    controller.abort();
    observer?.disconnect();
    activeFocusRestorers.delete(list);
  }

  const observer =
    typeof MutationObserver === 'function'
      ? new MutationObserver(() => restore())
      : undefined;
  observer?.observe(list, { childList: true, subtree: true });
  for (const type of ['pointerdown', 'keydown']) {
    doc.addEventListener(
      type,
      event => {
        if (event !== triggerEvent) cleanup();
      },
      { signal, capture: true }
    );
  }
  activeFocusRestorers.set(list, cleanup);

  // Frameworks may move the active row synchronously or during the next render.
  queueMicrotask(() => restore(true));
  const scheduleFrame =
    typeof globalThis.requestAnimationFrame === 'function'
      ? globalThis.requestAnimationFrame
      : queueMicrotask;
  scheduleFrame(() => {
    restore();
    cleanup();
  });
  if (activate) {
    target.focus();
    target.click();
    restore();
  }
  return cleanup;
}

export function handleTabKeyDown(event: TabKeyEvent): HTMLElement | undefined {
  const { key, target } = event;
  if (
    !keyboardKeys.includes(key) ||
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    !(target instanceof HTMLElement)
  ) {
    return undefined;
  }

  const list = target.closest<HTMLElement>('[role="tablist"]');
  if (!list) {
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
    if (vertical && !list.matches('[aria-orientation="vertical"]')) {
      return undefined;
    }
    const rtl = !vertical && getComputedStyle(list).direction === 'rtl';
    next = tabs.at((index + (rtl ? -direction : direction)) % tabs.length);
  }

  event.preventDefault();
  if (next && next !== target) {
    watchTabFocus(list, next, event, true);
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
  const selector = '[role="tab"]';
  const rawTabs = new Set(collectDomTabRows(list, selector).flat());
  for (const tab of ownedTabs(list, list, selector)) rawTabs.add(tab);

  return Array.from(rawTabs, (element, index) => {
    const { disabled, ariaDisabled } = isDomElementDisabled(
      element,
      managedAriaDisabled
    );
    const value = element.dataset['tabValue'] ?? (element.id || String(index));
    const panelId = element.getAttribute('aria-controls');
    return {
      element,
      value,
      disabled,
      ...(ariaDisabled !== undefined && { ariaDisabled }),
      hidden: Boolean(element.hidden),
      ...(element.id && { id: element.id }),
      ...(panelId !== null && { panelId })
    };
  });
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
    const panelValue = panel.dataset['tabPanel'];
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
    (tablist.dataset['rows'] ? Number(tablist.dataset['rows']) : undefined);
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

  const resolveState = (items: DomTabDescriptor[]) =>
    createTabsState<string, DomTabDescriptor>({
      items,
      ...(currentValue !== undefined && { value: currentValue }),
      ...(rowsOption !== undefined && { rows: rowsOption }),
      orientation
    });
  let currentState = resolveState(initialDescriptors);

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

    currentState = resolveState(descriptors);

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
        let rowEl = rowByIndex.get(row.index);
        rowEl ??= doc.createElement('div');
        rowEl.dataset['rowIndex'] = String(row.index);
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
        ...(isNativeButton && { type: el.getAttribute('type') ?? 'button' }),
        styled: options.styled ?? false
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
