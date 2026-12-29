import { createMemo, createSignal, type Accessor } from 'solid-js';

import { solidControl } from '../common/adapters/solid';
import { createAdapterState } from './adapterState';
import {
  TABS_CLASS_NAMES,
  getTabAttributes,
  getTabPanelAttributes,
  getTabRowAttributes,
  getTabsListAttributes,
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
  type TabsKeyboardKey,
  type TabsListAttributes,
  type TabsOrientation,
  type TabsRow,
  type TabsState
} from './core';
import { mountTabs } from './dom';

export type MaybeAccessor<T> = T | Accessor<T>;

export type CreateTabsOptions<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly items: MaybeAccessor<readonly TItem[]>;
  readonly value?: MaybeAccessor<T | undefined>;
  readonly defaultValue?: T;
  readonly rows?: MaybeAccessor<number | undefined>;
  readonly orientation?: MaybeAccessor<TabsOrientation | undefined>;
  readonly idPrefix?: MaybeAccessor<string | undefined>;
  readonly styled?: MaybeAccessor<boolean | undefined>;
  readonly onChange?: (value: T, event?: Event) => void;
};

export type SolidTabsListPropsOptions = TabsClassOptions & {
  readonly onKeyDown?: (event: KeyboardEvent) => void;
};

export type SolidTabsListProps = TabsListAttributes & {
  readonly onKeyDown: (event: KeyboardEvent) => void;
};

export type SolidTabButtonType = 'button' | 'submit' | 'reset';

export type SolidTabPropsOptions<T = unknown> = Omit<
  TabAttributeOptions,
  'type'
> & {
  readonly type?: SolidTabButtonType;
  readonly onClick?: (value: T, event: MouseEvent) => void;
  readonly onMouseDown?: (event: MouseEvent) => void;
};

export type SolidTabProps = Omit<TabAttributes, 'type'> & {
  readonly type?: SolidTabButtonType;
  readonly 'data-tab-value'?: string;
  readonly onMouseDown: (event: MouseEvent) => void;
  readonly onClick: (event: MouseEvent) => void;
};

export type SolidTabsAdapter<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly value: Accessor<T | undefined>;
  readonly state: Accessor<TabsState<T, TItem>>;
  readonly tabs: Accessor<readonly ResolvedTab<T, TItem>[]>;
  readonly logicalRows: Accessor<readonly TabsRow<T, TItem>[]>;
  readonly orderedRows: Accessor<readonly TabsRow<T, TItem>[]>;
  readonly selectedTab: Accessor<ResolvedTab<T, TItem> | undefined>;
  readonly focusableTab: Accessor<ResolvedTab<T, TItem> | undefined>;
  readonly isMultiRow: Accessor<boolean>;
  readonly rowCount: Accessor<number>;
  readonly orientation: Accessor<TabsOrientation>;
  readonly select: (value: T, event?: Event) => boolean;
  readonly handleKeyDown: (event: TabKeyEvent) => HTMLElement | undefined;
  readonly getListProps: (
    options?: SolidTabsListPropsOptions
  ) => SolidTabsListProps;
  readonly getRowProps: (
    row: Pick<TabsRow<T, TItem>, 'index'>,
    options?: TabsClassOptions
  ) => TabRowAttributes;
  readonly getTabProps: (
    tab: ResolvedTab<T, TItem>,
    options?: SolidTabPropsOptions<T>
  ) => SolidTabProps;
  readonly getPanelProps: (
    tab: Pick<ResolvedTab<T, TItem>, 'selected' | 'id' | 'panelId'>,
    options?: TabsClassOptions
  ) => TabPanelAttributes;
};

function readValue<T>(input: MaybeAccessor<T>): T {
  return typeof input === 'function' ? (input as Accessor<T>)() : input;
}

export function createTabs<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
>(options: CreateTabsOptions<T, TItem>): SolidTabsAdapter<T, TItem> {
  const isControlled = options.value !== undefined;
  const [internalValue, setInternalValue] = createSignal<{
    readonly current: T | undefined;
  }>({ current: options.defaultValue });

  const value: Accessor<T | undefined> = createMemo(() =>
    isControlled ? readValue(options.value) : internalValue().current
  );

  const isStyled: Accessor<boolean> = createMemo(
    () => readValue(options.styled) ?? true
  );

  const state: Accessor<TabsState<T, TItem>> = createMemo(() =>
    createAdapterState<T, TItem>({
      items: readValue(options.items),
      value: value(),
      rows: readValue(options.rows),
      orientation: readValue(options.orientation),
      idPrefix: readValue(options.idPrefix)
    })
  );

  const tabs = createMemo(() => state().tabs);
  const logicalRows = createMemo(() => state().logicalRows);
  const orderedRows = createMemo(() => state().orderedRows);
  const selectedTab = createMemo(() => state().selectedTab);
  const focusableTab = createMemo(() => state().focusableTab);
  const isMultiRow = createMemo(() => state().isMultiRow);
  const rowCount = createMemo(() => state().rowCount);
  const orientation = createMemo(() => state().orientation);

  const select = (nextValue: T, event?: Event): boolean => {
    const match = state().tabs.find(tab => tab.value === nextValue);
    if (!match?.enabled) {
      return false;
    }
    if (!isControlled) {
      setInternalValue({ current: nextValue });
    }
    options.onChange?.(nextValue, event);
    return true;
  };

  const getListProps = (
    propsOptions?: SolidTabsListPropsOptions
  ): SolidTabsListProps => {
    const styled = propsOptions?.styled ?? isStyled();
    return {
      ...getTabsListAttributes(state(), { ...propsOptions, styled }),
      onKeyDown: (event: KeyboardEvent) => {
        propsOptions?.onKeyDown?.(event);
        handleTabKeyDown(event);
      }
    };
  };

  const getRowProps = (
    row: Pick<TabsRow<T, TItem>, 'index'>,
    propsOptions?: TabsClassOptions
  ): TabRowAttributes => {
    const styled = propsOptions?.styled ?? isStyled();
    return getTabRowAttributes(row, { ...propsOptions, styled });
  };

  const getTabProps = (
    tab: ResolvedTab<T, TItem>,
    propsOptions?: SolidTabPropsOptions<T>
  ): SolidTabProps => {
    const styled = propsOptions?.styled ?? isStyled();
    const { type, ...attrs } = getTabAttributes(tab, {
      ...propsOptions,
      styled
    });
    const buttonType: SolidTabButtonType | undefined =
      type === 'button' || type === 'submit' || type === 'reset'
        ? type
        : undefined;
    const dataTabValue =
      typeof tab.value === 'string' || typeof tab.value === 'number'
        ? String(tab.value)
        : undefined;

    return {
      ...attrs,
      ...(buttonType !== undefined ? { type: buttonType } : {}),
      ...(dataTabValue !== undefined ? { 'data-tab-value': dataTabValue } : {}),
      onMouseDown: (event: MouseEvent) => {
        if (tab.disabled) {
          event.preventDefault();
          return;
        }
        propsOptions?.onMouseDown?.(event);
      },
      onClick: (event: MouseEvent) => {
        if (tab.disabled) {
          event.preventDefault();
          return;
        }
        const target =
          event.currentTarget instanceof HTMLElement
            ? event.currentTarget
            : event.target instanceof HTMLElement
              ? event.target
              : null;
        const list = target?.closest<HTMLElement>('[role="tablist"]');
        if (list && target && state().isMultiRow) {
          preserveTabFocus(list, target, event);
        }
        if (!event.defaultPrevented) propsOptions?.onClick?.(tab.value, event);
        if (!event.defaultPrevented) select(tab.value, event);
      }
    };
  };

  const getPanelProps = (
    tab: Pick<ResolvedTab<T, TItem>, 'selected' | 'id' | 'panelId'>,
    propsOptions?: TabsClassOptions
  ): TabPanelAttributes => {
    const styled = propsOptions?.styled ?? isStyled();
    return getTabPanelAttributes(tab, { ...propsOptions, styled });
  };

  return {
    value,
    state,
    tabs,
    logicalRows,
    orderedRows,
    selectedTab,
    focusableTab,
    isMultiRow,
    rowCount,
    orientation,
    select,
    handleKeyDown: handleTabKeyDown,
    getListProps,
    getRowProps,
    getTabProps,
    getPanelProps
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
  type TabsKeyboardKey,
  type TabsListAttributes,
  type TabsOrientation,
  type TabsRow,
  type TabsState
};

export type { TabsItem, TabsOptions } from './dom';
export const createTabsRef = /* @__PURE__ */ solidControl(mountTabs);
