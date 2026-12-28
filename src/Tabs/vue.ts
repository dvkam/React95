import {
  Comment,
  Fragment,
  Text,
  cloneVNode,
  computed,
  defineComponent,
  h,
  inject,
  isVNode,
  onBeforeUnmount,
  provide,
  toValue,
  type ComputedRef,
  type DefineSetupFnComponent,
  type InjectionKey,
  type MaybeRefOrGetter,
  type PropType,
  type PublicProps,
  type SlotsType,
  type VNode
} from 'vue';

import { isComposing } from '../common/isComposing';
import {
  TAB_BODY_CLASS_NAME,
  createTabsState,
  getTabAttributes,
  getTabPanelAttributes,
  getTabRowAttributes,
  getTabsListAttributes,
  handleTabKeyDown,
  isTabDisabled,
  preserveTabFocus,
  type ResolvedTab,
  type TabAttributeOptions,
  type TabAttributes,
  type TabDescriptor,
  type TabPanelAttributes,
  type TabRowAttributes,
  type TabsClassOptions,
  type TabsListAttributes,
  type TabsOrientation,
  type TabsRow,
  type TabsState
} from './core';

export type VueTabsProps<T = unknown> = {
  readonly modelValue?: T;
  readonly value?: T;
  readonly rows?: number;
  readonly orientation?: TabsOrientation;
  readonly styled?: boolean;
  readonly as?: string;
  readonly idPrefix?: string | undefined;
};

export type VueTabsSlots = {
  readonly default?: () => VNode[];
};

export type VueTabsEmits<T = unknown> = {
  (event: 'update:modelValue', value: T): void;
  (event: 'change', value: T, mouseEvent: MouseEvent): void;
};

export type VueTabsComponentProps<T = unknown> = VueTabsProps<T> & {
  readonly 'onUpdate:modelValue'?: (value: T) => void;
  readonly onChange?: (value: T, event: MouseEvent) => void;
} & PublicProps;

type VueTabsEmitOptions<T = unknown> = {
  'update:modelValue': (value: T) => void;
  change: (value: T, event: MouseEvent) => void;
};

export type VueTabsInstance<T = unknown> = InstanceType<
  DefineSetupFnComponent<
    VueTabsProps<T>,
    VueTabsEmitOptions<T>,
    SlotsType<VueTabsSlots>
  >
>;

export type VueTabsComponent = {
  readonly __isFragment?: never;
  readonly __isTeleport?: never;
  readonly __isSuspense?: never;
  new <T = unknown>(props?: VueTabsComponentProps<T>): VueTabsInstance<T>;
};

export type VueTabProps<T = unknown> = {
  readonly value?: T;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly ariaDisabled?: boolean | 'true' | 'false' | undefined;
  readonly hidden?: boolean;
  readonly href?: string | undefined;
  readonly type?: string | undefined;
  readonly as?: string;
  readonly styled?: boolean;
  readonly id?: string | undefined;
  readonly panelId?: string | undefined;
  readonly tabindex?: number | undefined;
};

export type VueTabSlots = {
  readonly default?: () => VNode[];
};

export type VueTabEmits<T = unknown> = {
  (event: 'select', value: T, mouseEvent: MouseEvent): void;
};

export type VueTabComponentProps<T = unknown> = VueTabProps<T> & {
  readonly onSelect?: (value: T, event: MouseEvent) => void;
} & PublicProps;

type VueTabEmitOptions<T = unknown> = {
  select: (value: T, event: MouseEvent) => void;
};

export type VueTabInstance<T = unknown> = InstanceType<
  DefineSetupFnComponent<
    VueTabProps<T>,
    VueTabEmitOptions<T>,
    SlotsType<VueTabSlots>
  >
>;

export type VueTabComponent = {
  readonly __isFragment?: never;
  readonly __isTeleport?: never;
  readonly __isSuspense?: never;
  new <T = unknown>(props?: VueTabComponentProps<T>): VueTabInstance<T>;
};

export type VueTabBodyProps = {
  readonly as?: string;
  readonly styled?: boolean;
  readonly selected?: boolean;
  readonly id?: string;
  readonly tabId?: string;
};

export type UseTabsOptions<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly items: MaybeRefOrGetter<readonly TItem[]>;
  readonly value?: MaybeRefOrGetter<T | undefined>;
  readonly rows?: MaybeRefOrGetter<number | undefined>;
  readonly orientation?: MaybeRefOrGetter<TabsOrientation | undefined>;
  readonly idPrefix?: MaybeRefOrGetter<string | undefined>;
  readonly styled?: MaybeRefOrGetter<boolean | undefined>;
};

export type UseTabsReturn<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
> = {
  readonly state: ComputedRef<TabsState<T, TItem>>;
  readonly listAttrs: ComputedRef<TabsListAttributes>;
  readonly getRowAttrs: (
    row: Pick<TabsRow<T, TItem>, 'index'>,
    options?: TabsClassOptions
  ) => TabRowAttributes;
  readonly getTabAttrs: (
    tab: ResolvedTab<T, TItem>,
    options?: TabAttributeOptions
  ) => TabAttributes;
  readonly getPanelAttrs: (
    tab: Pick<ResolvedTab<T, TItem>, 'selected' | 'id' | 'panelId'>,
    options?: TabsClassOptions
  ) => TabPanelAttributes;
  readonly onKeyDown: (event: KeyboardEvent) => HTMLElement | undefined;
};

type VueTabVNodeDescriptor = TabDescriptor & {
  readonly vnode: VNode;
};

function isVNodeBooleanPropTrue(value: unknown): boolean {
  return value === true || value === '';
}

function normalizeAriaDisabled(
  value: unknown
): boolean | 'true' | 'false' | undefined {
  if (value === true || value === 'true') {
    return 'true';
  }
  if (value === false || value === 'false') {
    return 'false';
  }
  return undefined;
}

function invokeAttrListener(handler: unknown, event: unknown): void {
  if (typeof handler === 'function') {
    (handler as (e: unknown) => void)(event);
    return;
  }
  if (Array.isArray(handler)) {
    for (const item of handler) {
      if (typeof item === 'function') {
        (item as (e: unknown) => void)(event);
      }
    }
  }
}

function resolveOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function isElementTabDisabled(el: HTMLElement): boolean {
  return (
    el.hasAttribute('disabled') ||
    el.getAttribute('aria-disabled') === 'true' ||
    el.getAttribute('data-disabled') === '' ||
    el.getAttribute('data-disabled') === 'true'
  );
}

function handleNonNativeTabActivation(event: KeyboardEvent): boolean {
  if (
    isComposing(event) ||
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    !(event.target instanceof HTMLElement)
  ) {
    return false;
  }

  const isEnter = event.key === 'Enter';
  const isSpace = event.key === ' ' || event.key === 'Spacebar';
  if (!isEnter && !isSpace) {
    return false;
  }

  const target = event.target;
  if (!target.matches('[role="tab"]')) {
    return false;
  }

  if (target.tagName === 'BUTTON') {
    return false;
  }

  if (isEnter && target.tagName === 'A' && target.hasAttribute('href')) {
    return false;
  }

  event.preventDefault();
  if (isElementTabDisabled(target)) {
    return true;
  }

  target.click();
  return true;
}

function flattenSlotVNodes(nodes: readonly VNode[] | undefined): VNode[] {
  if (!nodes) {
    return [];
  }
  const result: VNode[] = [];
  for (const node of nodes) {
    if (!isVNode(node) || node.type === Comment || node.type === Text) {
      continue;
    }
    if (node.type === Fragment && Array.isArray(node.children)) {
      result.push(
        ...flattenSlotVNodes(node.children.filter(child => isVNode(child)))
      );
      continue;
    }
    result.push(node);
  }
  return result;
}

export function useTabs<
  T = unknown,
  TItem extends TabDescriptor<T> = TabDescriptor<T>
>(options: UseTabsOptions<T, TItem>): UseTabsReturn<T, TItem> {
  const state = computed(() => {
    const value = toValue(options.value);
    const rows = toValue(options.rows);
    const orientation = toValue(options.orientation);
    const idPrefix = toValue(options.idPrefix);
    return createTabsState<T, TItem>({
      items: toValue(options.items),
      ...(value !== undefined ? { value } : {}),
      ...(rows !== undefined ? { rows } : {}),
      ...(orientation !== undefined ? { orientation } : {}),
      ...(idPrefix !== undefined ? { idPrefix } : {})
    });
  });

  const styled = computed(() => toValue(options.styled) ?? true);

  const listAttrs = computed(() =>
    getTabsListAttributes(state.value, { styled: styled.value })
  );

  return {
    state,
    listAttrs,
    getRowAttrs: (row, rowOptions) =>
      getTabRowAttributes(row, {
        styled: rowOptions?.styled ?? styled.value,
        ...(rowOptions?.className !== undefined
          ? { className: rowOptions.className }
          : {})
      }),
    getTabAttrs: (tab, tabOptions) =>
      getTabAttributes(tab, {
        ...tabOptions,
        styled: tabOptions?.styled ?? styled.value
      }),
    getPanelAttrs: (tab, panelOptions) =>
      getTabPanelAttributes(tab, {
        styled: panelOptions?.styled ?? styled.value,
        ...(panelOptions?.className !== undefined
          ? { className: panelOptions.className }
          : {})
      }),
    onKeyDown: (event: KeyboardEvent) => handleTabKeyDown(event)
  };
}

const TABS_CONTEXT_KEY: InjectionKey<boolean> = Symbol('Kit95Tabs');

const TabsImpl = defineComponent({
  name: 'Kit95Tabs',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: null as unknown as PropType<unknown>
    },
    value: {
      type: null as unknown as PropType<unknown>
    },
    rows: {
      type: Number,
      default: 1
    },
    orientation: {
      type: String as PropType<TabsOrientation>,
      default: 'horizontal'
    },
    styled: {
      type: Boolean,
      default: true
    },
    as: {
      type: String,
      default: 'div'
    },
    idPrefix: {
      type: String as PropType<string | undefined>
    }
  },
  emits: {
    'update:modelValue': (_: unknown) => true,
    change: (_: unknown, _1: MouseEvent) => true
  },
  setup(props, { attrs, emit, slots }) {
    provide(TABS_CONTEXT_KEY, true);

    let attachedListEl: HTMLElement | null = null;
    let latestOnKeydown: unknown = undefined;

    const onListKeydown = (event: KeyboardEvent) => {
      invokeAttrListener(latestOnKeydown, event);
      if (!handleNonNativeTabActivation(event)) {
        handleTabKeyDown(event);
      }
    };

    const detachListKeydown = () => {
      if (attachedListEl) {
        attachedListEl.removeEventListener('keydown', onListKeydown);
        attachedListEl = null;
      }
    };

    const setListElement = (el: unknown) => {
      const nextEl = el instanceof HTMLElement ? el : null;
      if (nextEl === attachedListEl) {
        return;
      }
      detachListKeydown();
      if (nextEl) {
        nextEl.addEventListener('keydown', onListKeydown);
        attachedListEl = nextEl;
      }
    };

    onBeforeUnmount(detachListKeydown);

    return () => {
      const childVNodes = flattenSlotVNodes(slots['default']?.());
      const items: VueTabVNodeDescriptor[] = childVNodes.map(vnode => {
        const vnodeProps: Record<string, unknown> = vnode.props ?? {};
        const panelIdRaw =
          vnodeProps['panelId'] ??
          vnodeProps['panel-id'] ??
          vnodeProps['aria-controls'] ??
          vnodeProps['ariaControls'];
        const ariaDisabled = normalizeAriaDisabled(
          vnodeProps['ariaDisabled'] ?? vnodeProps['aria-disabled']
        );
        const id = resolveOptionalString(vnodeProps['id']);
        const panelId = resolveOptionalString(panelIdRaw);
        return {
          vnode,
          value: vnodeProps['value'],
          disabled: isVNodeBooleanPropTrue(vnodeProps['disabled']),
          ...(ariaDisabled !== undefined ? { ariaDisabled } : {}),
          hidden: isVNodeBooleanPropTrue(vnodeProps['hidden']),
          ...(id !== undefined ? { id } : {}),
          ...(panelId !== undefined ? { panelId } : {})
        };
      });

      const activeValue =
        props.modelValue !== undefined ? props.modelValue : props.value;

      const tabsState = createTabsState<unknown, VueTabVNodeDescriptor>({
        items,
        ...(activeValue !== undefined ? { value: activeValue } : {}),
        rows: props.rows,
        orientation: props.orientation,
        ...(props.idPrefix !== undefined ? { idPrefix: props.idPrefix } : {})
      });

      const listAttrs = getTabsListAttributes(tabsState, {
        styled: props.styled
      });
      const { class: attrClass, onKeydown, ...restAttrs } = attrs;
      latestOnKeydown = onKeydown;

      return h(
        props.as,
        {
          // Firefox otherwise puts the scrollable list before its active tab.
          tabindex: -1,
          ...restAttrs,
          ...listAttrs,
          ref: setListElement,
          class: [listAttrs.class, attrClass]
        },
        tabsState.orderedRows.map(row => {
          const rowAttrs = getTabRowAttributes(row, { styled: props.styled });
          return h(
            'div',
            {
              key: row.index,
              ...rowAttrs,
              'data-testid': 'tab-row'
            },
            row.tabs.map(tab => {
              const vnodeProps = tab.item.vnode.props ?? {};
              return cloneVNode(tab.item.vnode, {
                selected: tab.selected,
                tabindex: tab.tabIndex,
                ...(tab.id !== undefined ? { id: tab.id } : {}),
                ...(tab.panelId !== undefined ? { panelId: tab.panelId } : {}),
                ...(vnodeProps['styled'] === undefined
                  ? { styled: props.styled }
                  : {}),
                onSelect: (tabValue: unknown, event: MouseEvent) => {
                  emit('update:modelValue', tabValue);
                  emit('change', tabValue, event);
                }
              });
            })
          );
        })
      );
    };
  }
});

export const Tabs: VueTabsComponent = TabsImpl as unknown as VueTabsComponent;

const TabImpl = defineComponent({
  name: 'Kit95Tab',
  inheritAttrs: false,
  props: {
    value: {
      type: null as unknown as PropType<unknown>
    },
    selected: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    ariaDisabled: {
      type: [Boolean, String] as PropType<
        boolean | 'true' | 'false' | undefined
      >,
      default: undefined
    },
    hidden: {
      type: Boolean,
      default: false
    },
    href: {
      type: String as PropType<string | undefined>
    },
    type: {
      type: String as PropType<string | undefined>
    },
    as: {
      type: String,
      default: 'button'
    },
    styled: {
      type: Boolean,
      default: true
    },
    id: {
      type: String as PropType<string | undefined>
    },
    panelId: {
      type: String as PropType<string | undefined>
    },
    tabindex: {
      type: Number as PropType<number | undefined>
    }
  },
  emits: {
    select: (_: unknown, _1: MouseEvent) => true
  },
  setup(props, { attrs, emit, slots }) {
    const insideTabs = inject(TABS_CONTEXT_KEY, false);

    return () => {
      const {
        class: attrClass,
        onClick,
        onKeydown,
        onMousedown,
        'aria-disabled': attrAriaDisabled,
        'aria-controls': attrAriaControls,
        ...restAttrs
      } = attrs;

      const resolvedAriaDisabled =
        props.ariaDisabled ?? normalizeAriaDisabled(attrAriaDisabled);
      const resolvedPanelId =
        resolveOptionalString(props.panelId) ??
        resolveOptionalString(attrAriaControls);
      const isNativeButton = props.as === 'button';
      const isNonButtonIntrinsic = !isNativeButton;
      const isDisabled = isTabDisabled({
        disabled: props.disabled,
        ...(resolvedAriaDisabled !== undefined
          ? { ariaDisabled: resolvedAriaDisabled }
          : {})
      });
      const resolvedTabIndex: 0 | -1 =
        props.tabindex === 0 || (props.tabindex === undefined && props.selected)
          ? 0
          : -1;

      const tabAttrs = getTabAttributes(
        {
          selected: props.selected,
          disabled: isDisabled,
          hidden: props.hidden,
          tabIndex: resolvedTabIndex,
          ...(props.id !== undefined ? { id: props.id } : {}),
          ...(resolvedPanelId !== undefined
            ? { panelId: resolvedPanelId }
            : {}),
          item: {
            disabled: props.disabled,
            ...(resolvedAriaDisabled !== undefined
              ? { ariaDisabled: resolvedAriaDisabled }
              : {})
          }
        },
        {
          nativeButton: isNativeButton,
          nonButtonIntrinsic: isNonButtonIntrinsic,
          ...(props.href !== undefined ? { href: props.href } : {}),
          ...(props.type !== undefined ? { type: props.type } : {}),
          styled: props.styled
        }
      );

      return h(
        props.as,
        {
          ...restAttrs,
          ...tabAttrs,
          class: [tabAttrs.class, attrClass],
          ...(!insideTabs || onKeydown !== undefined
            ? {
                onKeydown: (event: KeyboardEvent) => {
                  invokeAttrListener(onKeydown, event);
                  if (
                    event.target instanceof HTMLElement &&
                    !event.target.closest('[role="tablist"]')
                  ) {
                    handleNonNativeTabActivation(event);
                  }
                }
              }
            : {}),
          onMousedown: (event: MouseEvent) => {
            if (isDisabled) {
              event.preventDefault();
              return;
            }
            invokeAttrListener(onMousedown, event);
          },
          onClick: (event: MouseEvent) => {
            if (isDisabled) {
              event.preventDefault();
              return;
            }
            invokeAttrListener(onClick, event);
            const tabEl =
              event.currentTarget instanceof HTMLElement
                ? event.currentTarget
                : event.target instanceof HTMLElement
                  ? event.target.closest<HTMLElement>('[role="tab"]')
                  : null;
            if (tabEl) {
              if (tabEl.ownerDocument.activeElement === tabEl) {
                const list = tabEl.closest<HTMLElement>(
                  '[role="tablist"][data-multi-row="true"]'
                );
                if (list) {
                  preserveTabFocus(list, tabEl, event);
                }
              }
            }
            emit('select', props.value, event);
          }
        },
        slots['default']?.()
      );
    };
  }
});

export const Tab: VueTabComponent = TabImpl as unknown as VueTabComponent;

export const TabBody = defineComponent({
  name: 'Kit95TabBody',
  inheritAttrs: false,
  props: {
    as: {
      type: String,
      default: 'div'
    },
    styled: {
      type: Boolean,
      default: true
    },
    selected: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined
    },
    id: {
      type: String as PropType<string | undefined>
    },
    tabId: {
      type: String as PropType<string | undefined>
    }
  },
  setup(props, { attrs, slots }) {
    return () => {
      const { class: attrClass, ...restAttrs } = attrs;
      if (props.selected !== undefined || props.tabId !== undefined) {
        const panelAttrs = getTabPanelAttributes(
          {
            selected: props.selected ?? true,
            ...(props.tabId !== undefined ? { id: props.tabId } : {}),
            ...(props.id !== undefined ? { panelId: props.id } : {})
          },
          { styled: props.styled }
        );
        return h(
          props.as,
          {
            ...restAttrs,
            ...panelAttrs,
            class: [panelAttrs.class, attrClass]
          },
          slots['default']?.()
        );
      }

      return h(
        props.as,
        {
          ...restAttrs,
          ...(props.id !== undefined ? { id: props.id } : {}),
          class: [props.styled ? TAB_BODY_CLASS_NAME : undefined, attrClass]
        },
        slots['default']?.()
      );
    };
  }
});
