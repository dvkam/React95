import {
  computed,
  isSignal,
  signal,
  untracked,
  type Signal,
  type WritableSignal
} from '@angular/core';

import { angularControl, type ControlHost } from '../common/adapters/angular';
import { createAdapterState } from './adapterState';
import {
  TABS_CLASS_NAMES,
  getTabAttributes as getCoreTabAttributes,
  getTabPanelAttributes as getCoreTabPanelAttributes,
  getTabRowAttributes as getCoreTabRowAttributes,
  getTabsListAttributes as getCoreTabsListAttributes,
  handleTabKeyDown,
  isTabDisabled,
  isTabEnabled,
  preserveTabFocus,
  resolveNextTab,
  type ResolvedTab,
  type TabAttributeOptions,
  type TabAttributes,
  type TabDescriptor,
  type TabKeyEvent,
  type TabPanelAttributes,
  type TabRowAttributes,
  type TabsClassOptions,
  type TabsDirection,
  type TabsListAttributes,
  type TabsOrientation,
  type TabsRow,
  type TabsState
} from './core';
import { mountTabs, type TabsOptions } from './dom';

export type AngularTabsInput<T> = T | Signal<T>;

export type AngularTabItem<T = unknown> = TabDescriptor<T>;

export type AngularTabsOptions<
  T = unknown,
  TItem extends AngularTabItem<T> = AngularTabItem<T>
> = {
  readonly items: AngularTabsInput<readonly TItem[]>;
  readonly value?: Signal<T | undefined> | WritableSignal<T | undefined>;
  readonly defaultValue?: NoInfer<T>;
  readonly rows?: AngularTabsInput<number | undefined>;
  readonly orientation?: AngularTabsInput<TabsOrientation | undefined>;
  readonly idPrefix?: AngularTabsInput<string | undefined>;
  readonly panelId?: AngularTabsInput<string | undefined>;
  readonly styled?: AngularTabsInput<boolean | undefined>;
  readonly onChange?: (value: NoInfer<T>, event?: Event) => void;
};

export type AngularTabsAdapter<
  T = unknown,
  TItem extends AngularTabItem<T> = AngularTabItem<T>
> = {
  readonly value: Signal<T | undefined>;
  readonly state: Signal<TabsState<T, TItem>>;
  readonly tabs: Signal<readonly ResolvedTab<T, TItem>[]>;
  readonly logicalRows: Signal<readonly TabsRow<T, TItem>[]>;
  readonly orderedRows: Signal<readonly TabsRow<T, TItem>[]>;
  readonly selectedTab: Signal<ResolvedTab<T, TItem> | undefined>;
  readonly focusableTab: Signal<ResolvedTab<T, TItem> | undefined>;
  readonly isMultiRow: Signal<boolean>;
  readonly listAttrs: Signal<TabsListAttributes>;
  readonly getListAttributes: (
    options?: TabsClassOptions
  ) => TabsListAttributes;
  readonly getRowAttributes: (
    row: Pick<TabsRow<T, TItem>, 'index'>,
    options?: TabsClassOptions
  ) => TabRowAttributes;
  readonly getTabAttributes: (
    tab: ResolvedTab<T, TItem>,
    options?: TabAttributeOptions
  ) => TabAttributes;
  readonly getPanelAttributes: (
    tab: Pick<ResolvedTab<T, TItem>, 'selected' | 'id' | 'panelId'>,
    options?: TabsClassOptions
  ) => TabPanelAttributes;
  readonly getActivePanelAttributes: (
    options?: TabsClassOptions
  ) => TabPanelAttributes;
  readonly select: (value: T, event?: Event) => boolean;
  readonly onTabMouseDown: (
    tab: Pick<ResolvedTab<T, TItem>, 'disabled'>,
    event?: Event
  ) => void;
  readonly onTabClick: (
    tab: Pick<ResolvedTab<T, TItem>, 'value' | 'enabled'>,
    event?: Event
  ) => void;
  readonly onKeyDown: (event: TabKeyEvent) => HTMLElement | undefined;
  readonly resolveNext: (
    currentValue: T,
    key: string,
    options?: { readonly direction?: TabsDirection }
  ) => ResolvedTab<T, TItem> | undefined;
};

function readInput<T>(input: AngularTabsInput<T>): T {
  return isSignal(input) ? input() : input;
}

function isWritableSignal<T>(
  candidate: Signal<T>
): candidate is WritableSignal<T> {
  return typeof (candidate as { readonly set?: unknown }).set === 'function';
}

function applySharedPanelId<T, TItem extends AngularTabItem<T>>(
  baseState: TabsState<T, TItem>,
  fallbackPanelId: string | undefined
): TabsState<T, TItem> {
  if (fallbackPanelId === undefined) {
    return baseState;
  }

  const tabs = baseState.tabs.map(tab =>
    tab.item.panelId !== undefined ? tab : { ...tab, panelId: fallbackPanelId }
  );
  const mapRow = (row: TabsRow<T, TItem>): TabsRow<T, TItem> => ({
    ...row,
    tabs: row.tabs.map(tab => tabs[tab.index] ?? tab)
  });

  return {
    ...baseState,
    tabs,
    logicalRows: baseState.logicalRows.map(mapRow),
    orderedRows: baseState.orderedRows.map(mapRow),
    selectedTab: baseState.selectedTab
      ? tabs[baseState.selectedTab.index]
      : undefined,
    focusableTab: baseState.focusableTab
      ? tabs[baseState.focusableTab.index]
      : undefined
  };
}

export function createAngularTabs<
  TItem extends AngularTabItem = AngularTabItem
>(
  options: AngularTabsOptions<TItem['value'], TItem>
): AngularTabsAdapter<TItem['value'], TItem> {
  type T = TItem['value'];
  const internalValue = signal<T | undefined>(options.defaultValue);
  const value = computed<T | undefined>(() =>
    options.value ? options.value() : internalValue()
  );
  const styled = computed(() => readInput(options.styled) ?? true);
  const sharedPanelId = computed(() => readInput(options.panelId));

  const state = computed<TabsState<T, TItem>>(() =>
    applySharedPanelId(
      createAdapterState<T, TItem>({
        items: readInput(options.items),
        value: value(),
        rows: readInput(options.rows),
        orientation: readInput(options.orientation),
        idPrefix: readInput(options.idPrefix)
      }),
      sharedPanelId()
    )
  );

  const tabs = computed(() => state().tabs);
  const logicalRows = computed(() => state().logicalRows);
  const orderedRows = computed(() => state().orderedRows);
  const selectedTab = computed(() => state().selectedTab);
  const focusableTab = computed(() => state().focusableTab);
  const isMultiRow = computed(() => state().isMultiRow);

  const mergeClassOptions = (
    override?: TabsClassOptions
  ): TabsClassOptions => ({
    ...override,
    styled: override?.styled ?? styled()
  });

  const listAttrs = computed(() =>
    getCoreTabsListAttributes(state(), { styled: styled() })
  );

  const getListAttributes = (
    classOptions?: TabsClassOptions
  ): TabsListAttributes =>
    getCoreTabsListAttributes(state(), mergeClassOptions(classOptions));

  const getRowAttributes = (
    row: Pick<TabsRow<T, TItem>, 'index'>,
    classOptions?: TabsClassOptions
  ): TabRowAttributes =>
    getCoreTabRowAttributes(row, mergeClassOptions(classOptions));

  const getTabAttributes = (
    tab: ResolvedTab<T, TItem>,
    attrOptions?: TabAttributeOptions
  ): TabAttributes =>
    getCoreTabAttributes(tab, {
      ...attrOptions,
      styled: attrOptions?.styled ?? styled()
    });

  const getPanelAttributes = (
    tab: Pick<ResolvedTab<T, TItem>, 'selected' | 'id' | 'panelId'>,
    classOptions?: TabsClassOptions
  ): TabPanelAttributes =>
    getCoreTabPanelAttributes(tab, mergeClassOptions(classOptions));

  const getActivePanelAttributes = (
    panelOptions?: TabsClassOptions
  ): TabPanelAttributes => {
    const selected = selectedTab();
    const panelId = selected?.panelId ?? sharedPanelId();
    return getCoreTabPanelAttributes(
      {
        selected: Boolean(selected),
        ...(selected?.id !== undefined && { id: selected.id }),
        ...(panelId !== undefined && { panelId })
      },
      mergeClassOptions(panelOptions)
    );
  };

  const select = (nextValue: T, event?: Event): boolean => {
    const target = state().tabs.find(tab => tab.value === nextValue);
    if (!target?.enabled) {
      return false;
    }

    if (options.value) {
      if (isWritableSignal(options.value)) {
        options.value.set(nextValue);
      }
    } else {
      internalValue.set(nextValue);
    }

    options.onChange?.(nextValue, event);
    return true;
  };

  const onTabMouseDown = (
    tab: Pick<ResolvedTab<T, TItem>, 'disabled'>,
    event?: Event
  ): void => {
    if (tab.disabled) {
      event?.preventDefault();
    }
  };

  const onTabClick = (
    tab: Pick<ResolvedTab<T, TItem>, 'value' | 'enabled'>,
    event?: Event
  ): void => {
    if (!tab.enabled) {
      event?.preventDefault();
      return;
    }
    select(tab.value, event);
  };

  const onKeyDown = (event: TabKeyEvent): HTMLElement | undefined =>
    handleTabKeyDown(event);

  const resolveNext = (
    currentValue: T,
    key: string,
    nextOptions?: { readonly direction?: TabsDirection }
  ): ResolvedTab<T, TItem> | undefined =>
    resolveNextTab(state(), currentValue, key, nextOptions);

  return {
    value,
    state,
    tabs,
    logicalRows,
    orderedRows,
    selectedTab,
    focusableTab,
    isMultiRow,
    listAttrs,
    getListAttributes,
    getRowAttributes,
    getTabAttributes,
    getPanelAttributes,
    getActivePanelAttributes,
    select,
    onTabMouseDown,
    onTabClick,
    onKeyDown,
    resolveNext
  };
}

export {
  TABS_CLASS_NAMES,
  handleTabKeyDown,
  isTabDisabled,
  isTabEnabled,
  preserveTabFocus,
  resolveNextTab,
  type ResolvedTab,
  type TabAttributeOptions,
  type TabAttributes,
  type TabDescriptor,
  type TabKeyEvent,
  type TabPanelAttributes,
  type TabRowAttributes,
  type TabsClassOptions,
  type TabsDirection,
  type TabsListAttributes,
  type TabsOrientation,
  type TabsRow,
  type TabsState
};

export type { TabsItem, TabsOptions } from './dom';
export function connectTabs(
  host: ControlHost,
  options: () => TabsOptions
): void {
  // The event and the render effect share a snapshot for each signal change.
  const read = () => ({ ...options() });
  let snapshot = computed(read);

  angularControl<TabsOptions>((element, initial) => {
    let current = initial;
    let destroyed = false;
    const tabs = mountTabs(element, { ...initial, onChange });

    function update(next: TabsOptions) {
      // The scheduled render still tracks the signal after a synchronous update.
      if (current === next) return;
      current = next;
      tabs.update({ ...next, onChange });
    }

    function onChange(value: string, event: MouseEvent) {
      current.onChange?.(value, event);
      // The parent can decline, redirect or defer the selection. Only apply
      // what it accepted, without waiting a frame for afterRenderEffect.
      untracked(() => {
        if (!destroyed && host()?.nativeElement === element) update(snapshot());
      });
    }

    return {
      update,
      destroy() {
        destroyed = true;
        tabs.destroy();
        // Release cached panel nodes while a conditional view is hidden.
        snapshot = computed(read);
      }
    };
  })(host, () => snapshot());
}
