import {
  TABS_CLASS_NAME,
  TABS_CLASS_NAMES,
  TAB_BODY_CLASS_NAME,
  TAB_CLASS_NAME,
  TAB_ROW_CLASS_NAME,
  createTabsController,
  createTabsState,
  getTabAttributes,
  getTabPanelAttributes,
  getTabRowAttributes,
  getTabsListAttributes,
  handleTabKeyDown,
  isTabDisabled,
  isTabEnabled,
  preserveTabFocus,
  resolveNextTab,
  type DomTabDescriptor,
  type ResolvedTab,
  type TabAttributeOptions,
  type TabAttributes,
  type TabDescriptor,
  type TabKeyEvent,
  type TabPanelAttributes,
  type TabRowAttributes,
  type TabsClassOptions,
  type TabsController,
  type TabsControllerOptions,
  type TabsDirection,
  type TabsListAttributes,
  type TabsOrientation,
  type TabsRow,
  type TabsState,
  type TabsStateOptions
} from './core';

export {
  TABS_CLASS_NAME,
  TABS_CLASS_NAMES,
  TAB_BODY_CLASS_NAME,
  TAB_CLASS_NAME,
  TAB_ROW_CLASS_NAME,
  handleTabKeyDown,
  isTabDisabled,
  isTabEnabled,
  preserveTabFocus,
  resolveNextTab
};

export type {
  DomTabDescriptor,
  ResolvedTab,
  TabAttributeOptions,
  TabAttributes,
  TabDescriptor,
  TabKeyEvent,
  TabPanelAttributes,
  TabRowAttributes,
  TabsClassOptions,
  TabsController,
  TabsControllerOptions,
  TabsDirection,
  TabsListAttributes,
  TabsOrientation,
  TabsRow,
  TabsState,
  TabsStateOptions
};

export type SvelteTabsListProps = TabsListAttributes & {
  readonly onkeydown: (event: KeyboardEvent) => void;
};

export type SvelteTabsListPropsOptions = TabsClassOptions & {
  readonly onKeyDown?: (event: KeyboardEvent) => void;
};

export type SvelteTabButtonType = 'button' | 'submit' | 'reset';

export type SvelteTabPropsOptions<T = unknown> = Omit<
  TabAttributeOptions,
  'type'
> & {
  readonly type?: SvelteTabButtonType;
  readonly onClick?: (value: T, event: MouseEvent) => void;
  readonly onMouseDown?: (event: MouseEvent) => void;
};

export type SvelteTabProps = Omit<TabAttributes, 'type'> & {
  readonly type?: SvelteTabButtonType;
  readonly 'data-tab-value'?: string;
  readonly onmousedown: (event: MouseEvent) => void;
  readonly onclick: (event: MouseEvent) => void;
};

export type SvelteTabsOptions<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = TabsStateOptions<T, TItem> & {
  readonly styled?: boolean;
  readonly className?: string;
  readonly onChange?: (value: T, event?: Event) => void;
  readonly onKeyDown?: (event: KeyboardEvent) => void;
};

export type SvelteTabs<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly state: TabsState<T, TItem>;
  readonly value: T | undefined;
  readonly rowCount: number;
  readonly isMultiRow: boolean;
  readonly orientation: TabsOrientation;
  readonly tabs: readonly ResolvedTab<T, TItem>[];
  readonly logicalRows: readonly TabsRow<T, TItem>[];
  readonly orderedRows: readonly TabsRow<T, TItem>[];
  readonly selectedTab: ResolvedTab<T, TItem> | undefined;
  readonly focusableTab: ResolvedTab<T, TItem> | undefined;
  readonly listProps: SvelteTabsListProps;
  readonly getListProps: (
    options?: SvelteTabsListPropsOptions
  ) => SvelteTabsListProps;
  readonly getRowProps: (
    row: Pick<TabsRow<T, TItem>, 'index'>,
    options?: TabsClassOptions
  ) => TabRowAttributes;
  readonly getTabProps: (
    tab: ResolvedTab<T, TItem>,
    options?: SvelteTabPropsOptions<T>
  ) => SvelteTabProps;
  readonly getPanelProps: (
    tab: Pick<ResolvedTab<T, TItem>, 'selected' | 'id' | 'panelId'>,
    options?: TabsClassOptions
  ) => TabPanelAttributes;
  readonly select: (value: T, event?: Event) => boolean;
  readonly resolveNext: (
    key: string,
    options?: { readonly direction?: TabsDirection }
  ) => ResolvedTab<T, TItem> | undefined;
  readonly onKeyDown: (event: KeyboardEvent) => HTMLElement | undefined;
};

export type SvelteTabsActionOptions = TabsControllerOptions;

export type SvelteTabsAttachment = (node: HTMLElement) => () => void;

export type SvelteTabsActionReturn = {
  readonly update: (nextOptions?: SvelteTabsActionOptions) => void;
  readonly destroy: () => void;
};

function toTabDataValue(value: unknown): string | undefined {
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }
  return undefined;
}

export function createSvelteTabs<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
>(options: SvelteTabsOptions<T, TItem>): SvelteTabs<T, TItem> {
  const { styled = false, className, onChange, onKeyDown } = options;
  const state = createTabsState(options);

  const handleKeyDown = (
    event: KeyboardEvent,
    extraHandler?: (event: KeyboardEvent) => void
  ): HTMLElement | undefined => {
    onKeyDown?.(event);
    extraHandler?.(event);
    return handleTabKeyDown(event);
  };

  const select = (nextValue: T, event?: Event): boolean => {
    const target = state.tabs.find(tab => tab.value === nextValue);
    if (!target || !target.enabled) {
      return false;
    }
    if (nextValue !== state.value) {
      onChange?.(nextValue, event);
    }
    return true;
  };

  const getListProps = (
    listOptions?: SvelteTabsListPropsOptions
  ): SvelteTabsListProps => ({
    ...getTabsListAttributes(state, {
      styled: listOptions?.styled ?? styled,
      className: listOptions?.className ?? className
    }),
    onkeydown: (event: KeyboardEvent) => {
      handleKeyDown(event, listOptions?.onKeyDown);
    }
  });

  const getRowProps = (
    row: Pick<TabsRow<T, TItem>, 'index'>,
    rowOptions?: TabsClassOptions
  ): TabRowAttributes =>
    getTabRowAttributes(row, {
      styled: rowOptions?.styled ?? styled,
      className: rowOptions?.className
    });

  const getTabProps = (
    tab: ResolvedTab<T, TItem>,
    tabOptions?: SvelteTabPropsOptions<T>
  ): SvelteTabProps => {
    const attrs = getTabAttributes(tab, {
      ...tabOptions,
      styled: tabOptions?.styled ?? styled
    });
    const { type, ...restAttrs } = attrs;
    const buttonType: SvelteTabButtonType | undefined =
      type === 'submit' || type === 'reset' || type === 'button'
        ? type
        : undefined;
    const dataValue = toTabDataValue(tab.value);

    return {
      ...restAttrs,
      ...(buttonType !== undefined ? { type: buttonType } : {}),
      ...(dataValue !== undefined ? { 'data-tab-value': dataValue } : {}),
      onmousedown: (event: MouseEvent) => {
        if (tab.disabled) {
          event.preventDefault();
          return;
        }
        tabOptions?.onMouseDown?.(event);
      },
      onclick: (event: MouseEvent) => {
        if (tab.disabled) {
          event.preventDefault();
          return;
        }
        const tabEl =
          event.currentTarget instanceof HTMLElement
            ? event.currentTarget
            : event.target instanceof HTMLElement
              ? event.target.closest<HTMLElement>('[role="tab"]')
              : null;
        if (state.isMultiRow && tabEl) {
          const doc = tabEl.ownerDocument;
          const tablist = tabEl.closest<HTMLElement>('[role="tablist"]');
          if (
            tablist &&
            (doc.activeElement === tabEl || tabEl.contains(doc.activeElement))
          ) {
            preserveTabFocus(tablist, tabEl, event);
          }
        }
        tabOptions?.onClick?.(tab.value, event);
        onChange?.(tab.value, event);
      }
    };
  };

  const getPanelProps = (
    tab: Pick<ResolvedTab<T, TItem>, 'selected' | 'id' | 'panelId'>,
    panelOptions?: TabsClassOptions
  ): TabPanelAttributes =>
    getTabPanelAttributes(tab, {
      styled: panelOptions?.styled ?? styled,
      className: panelOptions?.className
    });

  return {
    state,
    value: state.value,
    rowCount: state.rowCount,
    isMultiRow: state.isMultiRow,
    orientation: state.orientation,
    tabs: state.tabs,
    logicalRows: state.logicalRows,
    orderedRows: state.orderedRows,
    selectedTab: state.selectedTab,
    focusableTab: state.focusableTab,
    listProps: getListProps(),
    getListProps,
    getRowProps,
    getTabProps,
    getPanelProps,
    select,
    resolveNext: (key, resolveOptions) => {
      if (state.value === undefined) {
        return undefined;
      }
      return resolveNextTab(state, state.value, key, resolveOptions);
    },
    onKeyDown: event => handleKeyDown(event)
  };
}

function collectOwnedElements(
  node: HTMLElement,
  panelsOption: TabsControllerOptions['panels']
): {
  readonly rows: HTMLElement[];
  readonly tabs: HTMLElement[];
  readonly panels: HTMLElement[];
} {
  const rows = Array.from(
    node.querySelectorAll<HTMLElement>(
      `:scope > [data-row-index], :scope > .${TAB_ROW_CLASS_NAME}`
    )
  );

  const tabs = Array.from(
    node.querySelectorAll<HTMLElement>('[role="tab"], [data-tab-value]')
  ).filter(tab => tab.closest('[role="tablist"]') === node);

  const panelSet = new Set<HTMLElement>();
  const doc = node.ownerDocument;
  const candidatePanels: HTMLElement[] = Array.isArray(panelsOption)
    ? [...panelsOption]
    : panelsOption instanceof HTMLElement || panelsOption instanceof Document
      ? Array.from(
          panelsOption.querySelectorAll<HTMLElement>(
            '[role="tabpanel"], [data-tab-panel]'
          )
        )
      : node.parentElement
        ? Array.from(
            node.parentElement.querySelectorAll<HTMLElement>('[data-tab-panel]')
          )
        : [];

  for (const panel of candidatePanels) {
    panelSet.add(panel);
  }
  for (const tab of tabs) {
    const controls = tab.getAttribute('aria-controls');
    if (controls) {
      const controlled = doc.getElementById(controls);
      if (controlled instanceof HTMLElement) {
        panelSet.add(controlled);
      }
    }
  }

  return { rows, tabs, panels: Array.from(panelSet) };
}

function createManagedTabsController(
  node: HTMLElement,
  options: SvelteTabsActionOptions
): TabsController {
  if (!node.hasAttribute('role')) {
    node.setAttribute('role', 'tablist');
  }

  const generatedClasses = new Map<HTMLElement, Set<string>>();
  const generatedDataDisabled = new Set<HTMLElement>();

  const recordBefore = (): {
    readonly classes: Map<HTMLElement, Set<string>>;
    readonly dataDisabled: Set<HTMLElement>;
  } => {
    const classes = new Map<HTMLElement, Set<string>>();
    const dataDisabled = new Set<HTMLElement>();
    const check = (el: HTMLElement, cls: string) => {
      if (el.classList.contains(cls)) {
        let set = classes.get(el);
        if (!set) {
          set = new Set();
          classes.set(el, set);
        }
        set.add(cls);
      }
    };

    check(node, TABS_CLASS_NAME);
    const { rows, tabs, panels } = collectOwnedElements(node, options.panels);
    for (const row of rows) check(row, TAB_ROW_CLASS_NAME);
    for (const tab of tabs) {
      check(tab, TAB_CLASS_NAME);
      if (tab.hasAttribute('data-disabled')) {
        dataDisabled.add(tab);
      }
    }
    for (const panel of panels) check(panel, TAB_BODY_CLASS_NAME);
    return { classes, dataDisabled };
  };

  const trackAdded = (before: {
    readonly classes: Map<HTMLElement, Set<string>>;
    readonly dataDisabled: Set<HTMLElement>;
  }) => {
    const track = (el: HTMLElement, cls: string) => {
      if (!el.classList.contains(cls) || before.classes.get(el)?.has(cls)) {
        return;
      }
      let set = generatedClasses.get(el);
      if (!set) {
        set = new Set();
        generatedClasses.set(el, set);
      }
      set.add(cls);
    };

    track(node, TABS_CLASS_NAME);
    const { rows, tabs, panels } = collectOwnedElements(node, options.panels);
    for (const row of rows) track(row, TAB_ROW_CLASS_NAME);
    for (const tab of tabs) {
      track(tab, TAB_CLASS_NAME);
      if (tab.hasAttribute('data-disabled') && !before.dataDisabled.has(tab)) {
        generatedDataDisabled.add(tab);
      }
    }
    for (const panel of panels) track(panel, TAB_BODY_CLASS_NAME);
  };

  const clearStaleGeneratedDataDisabled = () => {
    for (const tab of Array.from(generatedDataDisabled)) {
      if (
        !tab.hasAttribute('disabled') &&
        tab.getAttribute('aria-disabled') !== 'true'
      ) {
        tab.removeAttribute('data-disabled');
        generatedDataDisabled.delete(tab);
      }
    }
  };

  let pendingClickBefore: ReturnType<typeof recordBefore> | null = null;

  const flushPendingClick = () => {
    if (!pendingClickBefore) {
      return;
    }
    const before = pendingClickBefore;
    pendingClickBefore = null;
    trackAdded(before);
  };

  const onBeforeClick = () => {
    clearStaleGeneratedDataDisabled();
    pendingClickBefore = recordBefore();
  };

  const onAfterClick = () => {
    flushPendingClick();
  };

  node.addEventListener('click', onBeforeClick, true);

  const beforeInit = recordBefore();
  const controller = createTabsController(node, {
    ...options,
    onChange: options.onChange
      ? (value, tab, event) => {
          flushPendingClick();
          options.onChange?.(value, tab, event);
        }
      : undefined
  });
  trackAdded(beforeInit);

  node.addEventListener('click', onAfterClick);

  return {
    getValue: () => controller.getValue(),
    getState: () => controller.getState(),
    select: (value, selectOptions) => {
      const before = recordBefore();
      const result = controller.select(value, selectOptions);
      trackAdded(before);
      return result;
    },
    sync: () => {
      clearStaleGeneratedDataDisabled();
      const before = recordBefore();
      controller.sync();
      trackAdded(before);
    },
    destroy: () => {
      flushPendingClick();
      node.removeEventListener('click', onBeforeClick, true);
      node.removeEventListener('click', onAfterClick);
      controller.destroy();
      for (const [el, classes] of generatedClasses) {
        for (const cls of classes) {
          el.classList.remove(cls);
        }
      }
      generatedClasses.clear();
      for (const tab of generatedDataDisabled) {
        tab.removeAttribute('data-disabled');
      }
      generatedDataDisabled.clear();
    }
  };
}

export function attachSvelteTabs(
  options: SvelteTabsActionOptions = {}
): SvelteTabsAttachment {
  return (node: HTMLElement) => {
    const controller = createManagedTabsController(node, options);
    return () => {
      controller.destroy();
    };
  };
}

export function svelteTabs(
  node: HTMLElement,
  options: SvelteTabsActionOptions = {}
): SvelteTabsActionReturn {
  let currentOptions: SvelteTabsActionOptions = options;
  let suppressOnChange = false;

  const createWrappedController = (
    controllerOptions: SvelteTabsActionOptions
  ): TabsController =>
    createManagedTabsController(node, {
      ...controllerOptions,
      onChange: (value, tab, event) => {
        if (suppressOnChange) {
          return;
        }
        currentOptions.onChange?.(value, tab, event);
      }
    });

  let controller = createWrappedController(options);

  return {
    update(nextOptions: SvelteTabsActionOptions = {}) {
      const previous = currentOptions;
      currentOptions = nextOptions;

      const needsRecreate =
        nextOptions.rows !== previous.rows ||
        nextOptions.orientation !== previous.orientation ||
        nextOptions.panels !== previous.panels ||
        nextOptions.styled !== previous.styled;

      if (needsRecreate) {
        controller.destroy();
        controller = createWrappedController(nextOptions);
        return;
      }

      controller.sync();

      if (
        nextOptions.value !== undefined &&
        nextOptions.value !== controller.getValue()
      ) {
        suppressOnChange = true;
        try {
          controller.select(nextOptions.value);
        } finally {
          suppressOnChange = false;
        }
      }
    },
    destroy() {
      controller.destroy();
    }
  };
}
