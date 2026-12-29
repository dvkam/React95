import { expectTypeOf } from 'vitest';
import {
  Fragment,
  createCommentVNode,
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component
} from 'vue';

import { Tab, TabBody, Tabs, useTabs } from './vue';

function mountVue(component: Component): {
  readonly container: HTMLDivElement;
  readonly unmount: () => void;
} {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const app = createApp(component);
  app.mount(container);
  return {
    container,
    unmount: () => {
      app.unmount();
      container.remove();
    }
  };
}

function requireEl(parent: ParentNode, selector: string): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`Expected element matching ${selector}`);
  }
  return el;
}

describe('Vue Tabs adapter (kit95/tabs/vue)', () => {
  it('renders classes, ARIA relationships, and blocks disabled tabs', () => {
    const onChange = vi.fn();
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('div', [
            h(
              Tabs,
              {
                value: 'a',
                class: 'list',
                onChange
              },
              {
                default: () => [
                  h(
                    Tab,
                    {
                      value: 'a',
                      class: 'item',
                      id: 'tab-a',
                      'aria-controls': 'panel-a'
                    },
                    () => 'Settings'
                  ),
                  h(Tab, { value: 'b', disabled: true }, () => 'Other')
                ]
              }
            ),
            h(
              TabBody,
              {
                as: 'section',
                class: 'body',
                id: 'panel-a',
                role: 'tabpanel',
                'aria-labelledby': 'tab-a'
              },
              () => 'Content'
            )
          ]);
        }
      })
    );

    const list = requireEl(container, '[role="tablist"]');
    const tabA = requireEl(container, '#tab-a');
    const tabB = container.querySelectorAll<HTMLElement>('[role="tab"]')[1];
    const panel = requireEl(container, '[role="tabpanel"]');
    if (!tabB) {
      throw new Error('Expected second tab');
    }

    expect(list).toHaveClass('kit95-tabs', 'list');
    expect(list).not.toHaveAttribute('data-multi-row');
    expect(list).toHaveAttribute('tabindex', '-1');
    expect(tabA).toHaveClass('kit95-tab', 'item');
    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(tabA).toHaveAttribute('aria-controls', 'panel-a');
    expect(tabA.tabIndex).toBe(0);
    expect(tabA).not.toHaveAttribute('value');
    expect(panel.tagName).toBe('SECTION');
    expect(panel).toHaveClass('kit95-tab-body', 'body');

    const mousedown = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true
    });
    tabB.dispatchEvent(mousedown);
    expect(mousedown.defaultPrevented).toBe(true);
    tabB.click();
    expect(onChange).not.toHaveBeenCalled();

    unmount();
  });

  it.each(['ltr', 'rtl'] as const)(
    'moves one tab stop across reordered %s rows and skips disabled tabs',
    async direction => {
      const { container, unmount } = mountVue(
        defineComponent({
          setup() {
            const value = ref('A');
            return () =>
              h(
                Tabs,
                {
                  modelValue: value.value,
                  'onUpdate:modelValue': (next: unknown) => {
                    value.value = String(next);
                  },
                  rows: 2,
                  style: { direction }
                },
                {
                  default: () => [
                    h(Tab, { value: 'A', key: 'A' }, () => 'A'),
                    h(Tab, { value: 'B', key: 'B', disabled: true }, () => 'B'),
                    h(Tab, { value: 'C', key: 'C' }, () => 'C'),
                    h(Tab, { value: 'D', key: 'D' }, () => 'D'),
                    h(
                      Tab,
                      { value: 'E', key: 'E', 'aria-disabled': 'true' },
                      () => 'E'
                    ),
                    h(Tab, { value: 'F', key: 'F' }, () => 'F')
                  ]
                }
              );
          }
        })
      );

      const list = requireEl(container, '[role="tablist"]');
      const getTabByName = (name: string): HTMLElement => {
        const tab = Array.from(
          container.querySelectorAll<HTMLElement>('[role="tab"]')
        ).find(el => el.textContent === name);
        if (!tab) {
          throw new Error(`Expected tab ${name}`);
        }
        return tab;
      };

      getTabByName('A').focus();

      const move = async (key: string, expectedName: string) => {
        const current = requireEl(
          container,
          '[role="tab"][aria-selected="true"]'
        );
        current.dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true })
        );
        await nextTick();
        const active = requireEl(
          container,
          '[role="tab"][aria-selected="true"]'
        );
        expect(active.textContent).toBe(expectedName);
        expect(active).toHaveFocus();
        const focusable = Array.from(
          container.querySelectorAll<HTMLElement>('[role="tab"]')
        ).filter(tab => tab.tabIndex === 0);
        expect(focusable).toEqual([active]);
        expect(active.parentElement).toBe(list.lastElementChild);
      };

      const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const backward = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      await move(forward, 'C');
      await move(forward, 'D');
      await move('ArrowUp', 'A');
      await move(backward, 'F');
      await move('Home', 'A');
      await move('End', 'F');
      await move('ArrowDown', 'C');

      unmount();
    }
  );

  it('preserves focus across Vue microtask keyed row reordering even if DOM move drops focus to body', async () => {
    const { container, unmount } = mountVue(
      defineComponent({
        setup() {
          const value = ref('a');
          return () =>
            h(
              Tabs,
              {
                modelValue: value.value,
                'onUpdate:modelValue': (next: unknown) => {
                  value.value = String(next);
                },
                rows: 2,
                idPrefix: 'reorder'
              },
              {
                default: () => [
                  h(Tab, { value: 'a', key: 'a' }, () => 'A'),
                  h(Tab, { value: 'b', key: 'b' }, () => 'B'),
                  h(Tab, { value: 'c', key: 'c' }, () => 'C'),
                  h(Tab, { value: 'd', key: 'd' }, () => 'D')
                ]
              }
            );
        }
      })
    );

    const list = requireEl(container, '[role="tablist"]');
    const originalInsertBefore = list.insertBefore.bind(list);
    // Simulate Chromium dropping focus to document.body when Vue moves a keyed row.
    const spy = vi
      .spyOn(list, 'insertBefore')
      .mockImplementation((node: Node, child: Node | null) => {
        const active = document.activeElement;
        const result = originalInsertBefore(node, child);
        if (active instanceof HTMLElement && node.contains(active)) {
          active.blur();
        }
        return result;
      });

    const tabA = requireEl(container, '#reorder-tab-0');
    const tabC = requireEl(container, '#reorder-tab-2');
    tabA.focus();

    tabA.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
    );
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(tabC).toHaveAttribute('aria-selected', 'true');
    expect(tabC).toHaveFocus();
    expect(list.lastElementChild).toHaveAttribute('data-row-index', '1');

    // Repeated ArrowDown back to row 0 must still work and keep focus on tabA.
    tabC.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
    );
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(tabA).toHaveFocus();
    expect(list.lastElementChild).toHaveAttribute('data-row-index', '0');

    spy.mockRestore();
    unmount();

    // Three keyed rows A/B/C with C selected: focusing A and clicking it moves
    // row 0 to the bottom (B/C/A); focus must survive the DOM move so the next
    // arrow key still navigates inside the tablist.
    const threeRowMount = mountVue(
      defineComponent({
        setup() {
          const value = ref('c');
          return () =>
            h(
              Tabs,
              {
                modelValue: value.value,
                'onUpdate:modelValue': (next: unknown) => {
                  value.value = String(next);
                },
                rows: 3,
                idPrefix: 'three-row'
              },
              {
                default: () => [
                  h(Tab, { value: 'a', key: 'a' }, () => 'A'),
                  h(Tab, { value: 'b', key: 'b' }, () => 'B'),
                  h(Tab, { value: 'c', key: 'c' }, () => 'C')
                ]
              }
            );
        }
      })
    );

    const threeList = requireEl(threeRowMount.container, '[role="tablist"]');
    const originalThreeInsertBefore = threeList.insertBefore.bind(threeList);
    const threeSpy = vi
      .spyOn(threeList, 'insertBefore')
      .mockImplementation((node: Node, child: Node | null) => {
        const active = document.activeElement;
        const result = originalThreeInsertBefore(node, child);
        if (active instanceof HTMLElement && node.contains(active)) {
          active.blur();
        }
        return result;
      });

    const rowTabA = requireEl(threeRowMount.container, '#three-row-tab-0');
    const rowTabB = requireEl(threeRowMount.container, '#three-row-tab-1');
    const rowTabC = requireEl(threeRowMount.container, '#three-row-tab-2');

    expect(rowTabC).toHaveAttribute('aria-selected', 'true');
    expect(
      Array.from(threeList.children).map(row =>
        row.getAttribute('data-row-index')
      )
    ).toEqual(['0', '1', '2']);

    rowTabA.focus();
    rowTabA.click();
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(rowTabA).toHaveAttribute('aria-selected', 'true');
    expect(rowTabA).toHaveFocus();
    expect(
      Array.from(threeList.children).map(row =>
        row.getAttribute('data-row-index')
      )
    ).toEqual(['1', '2', '0']);

    // Subsequent arrow key must continue navigating inside the tablist.
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
    );
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(rowTabB).toHaveAttribute('aria-selected', 'true');
    expect(rowTabB).toHaveFocus();
    expect(
      Array.from(threeList.children).map(row =>
        row.getAttribute('data-row-index')
      )
    ).toEqual(['0', '2', '1']);

    threeSpy.mockRestore();
    threeRowMount.unmount();
  });

  it('supports headless mode (styled: false), non-button tabs, idPrefix, and Fragment/Comment slot children', async () => {
    const { container, unmount } = mountVue(
      defineComponent({
        setup() {
          const active = ref('one');
          const items = [
            { value: 'one', label: 'One' },
            { value: 'two', label: 'Two', href: 'https://example.com' },
            { value: 'three', label: 'Three', disabled: true }
          ];
          return () =>
            h('div', [
              h(
                Tabs,
                {
                  modelValue: active.value,
                  'onUpdate:modelValue': (next: unknown) => {
                    active.value = String(next);
                  },
                  onChange: (_value: unknown, event: MouseEvent) =>
                    event.preventDefault(),
                  styled: false,
                  idPrefix: 'headless'
                },
                {
                  default: () => [
                    createCommentVNode('v-if'),
                    h(
                      Fragment,
                      null,
                      items.map(item =>
                        h(
                          Tab,
                          {
                            key: item.value,
                            value: item.value,
                            as: item.href
                              ? 'a'
                              : item.disabled
                                ? 'div'
                                : 'button',
                            href: item.href,
                            ...(item.disabled
                              ? { disabled: item.disabled }
                              : {})
                          },
                          () => item.label
                        )
                      )
                    )
                  ]
                }
              ),
              h(
                TabBody,
                {
                  styled: false,
                  id: 'headless-panel-0',
                  tabId: 'headless-tab-0',
                  selected: active.value === 'one'
                },
                () => 'Panel one'
              ),
              h(
                TabBody,
                {
                  styled: false,
                  id: 'headless-panel-1',
                  tabId: 'headless-tab-1',
                  selected: active.value === 'two'
                },
                () => 'Panel two'
              )
            ]);
        }
      })
    );

    const list = requireEl(container, '[role="tablist"]');
    const row = requireEl(container, '[data-row-index="0"]');
    const tab0 = requireEl(container, '#headless-tab-0');
    const tab1 = requireEl(container, '#headless-tab-1');
    const tab2 = requireEl(container, '#headless-tab-2');
    const panel0 = requireEl(container, '#headless-panel-0');
    const panel1 = requireEl(container, '#headless-panel-1');

    expect(list.className).toBe('');
    expect(row.className).toBe('');
    expect(tab0.className).toBe('');
    expect(panel0.className).toBe('');
    expect(tab0).toHaveAttribute('aria-controls', 'headless-panel-0');
    expect(tab1.tagName).toBe('A');
    expect(tab1).toHaveAttribute('href', 'https://example.com');
    expect(tab2.tagName).toBe('DIV');
    expect(tab2).toHaveAttribute('aria-disabled', 'true');
    expect(tab2).not.toHaveAttribute('disabled');
    expect(panel0.hidden).toBe(false);
    expect(panel1.hidden).toBe(true);

    tab0.focus();
    tab0.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
    );
    await nextTick();

    expect(tab1).toHaveAttribute('aria-selected', 'true');
    expect(panel0.hidden).toBe(true);
    expect(panel1.hidden).toBe(false);

    unmount();
  });

  it('leaves the model alone when a tab cancels click or select', () => {
    const update = vi.fn();
    const change = vi.fn();
    const select = vi.fn((_value: unknown, event: MouseEvent) =>
      event.preventDefault()
    );
    let blocked = true;
    const { container, unmount } = mountVue(() =>
      h(
        Tabs,
        { value: 'a', onChange: change, 'onUpdate:modelValue': update },
        () => [
          h(Tab, { value: 'a' }, () => 'Tray'),
          h(
            Tab,
            {
              value: 'b',
              as: 'a',
              href: '#paper',
              onClick: (event: MouseEvent) => {
                if (blocked) event.preventDefault();
              },
              onSelect: select
            },
            () => 'Paper'
          )
        ]
      )
    );
    onTestFinished(unmount);
    const link = requireEl(container, 'a');
    link.click();
    expect(select).not.toHaveBeenCalled();
    blocked = false;
    link.click();
    expect(select).toHaveBeenCalledOnce();
    expect(update).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  });

  it('falls back to the first enabled tab and respects cancelled keydown events', () => {
    const onChange = vi.fn();
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h(
            Tabs,
            {
              value: 'a',
              onChange,
              onKeydown: (event: KeyboardEvent) => event.preventDefault()
            },
            {
              default: () => [
                h(Tab, { value: 'a', disabled: true }, () => 'A'),
                h(Tab, { value: 'b' }, () => 'B'),
                h(Tab, { value: 'c' }, () => 'C')
              ]
            }
          );
        }
      })
    );

    const tabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
    const tabB = tabs[1];
    if (!tabB) {
      throw new Error('Expected tab B');
    }
    expect(tabB.tabIndex).toBe(0);
    tabB.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'End',
        bubbles: true,
        cancelable: true
      })
    );
    expect(onChange).not.toHaveBeenCalled();

    unmount();
  });

  it('exposes a reactive useTabs composable over the shared core', () => {
    const value = ref('general');
    const items = ref([
      { value: 'general' },
      { value: 'display' },
      { value: 'sound' },
      { value: 'printer', disabled: true }
    ]);

    const { state, listAttrs, getRowAttrs, getTabAttrs, getPanelAttrs } =
      useTabs({
        items,
        value,
        rows: 2,
        idPrefix: 'prefs',
        styled: false
      });

    expect(listAttrs.value).toEqual({
      role: 'tablist',
      'data-multi-row': 'true'
    });
    expect(state.value.orderedRows.map(row => row.index)).toEqual([1, 0]);
    const firstRow = state.value.orderedRows[0];
    const firstTab = state.value.tabs[0];
    if (!firstRow || !firstTab) {
      throw new Error('Expected row and tab');
    }
    expect(getRowAttrs(firstRow)).toEqual({ 'data-row-index': '1' });
    expect(getTabAttrs(firstTab)).toEqual({
      role: 'tab',
      id: 'prefs-tab-0',
      type: 'button',
      'aria-selected': 'true',
      'aria-controls': 'prefs-panel-0',
      tabindex: 0
    });
    expect(getPanelAttrs(firstTab)).toEqual({
      role: 'tabpanel',
      id: 'prefs-panel-0',
      'aria-labelledby': 'prefs-tab-0'
    });

    value.value = 'sound';
    expect(state.value.orderedRows.map(row => row.index)).toEqual([0, 1]);
    expect(state.value.selectedTab?.value).toBe('sound');
  });

  it('preserves explicit aria-controls when Tabs uses idPrefix and keeps every tab linked after switching', async () => {
    const { container, unmount } = mountVue(
      defineComponent({
        setup() {
          const active = ref('controls');
          return () =>
            h('div', [
              h(
                Tabs,
                {
                  modelValue: active.value,
                  'onUpdate:modelValue': (next: unknown) => {
                    active.value = String(next);
                  },
                  idPrefix: 'prefs',
                  rows: 2
                },
                {
                  default: () => [
                    h(
                      Tab,
                      {
                        value: 'controls',
                        key: 'controls',
                        'aria-controls': 'example-tabpanel'
                      },
                      () => 'Controls'
                    ),
                    h(
                      Tab,
                      {
                        value: 'theme',
                        key: 'theme',
                        'aria-controls': 'example-tabpanel'
                      },
                      () => 'Theme'
                    ),
                    h(
                      Tab,
                      {
                        value: 'about',
                        key: 'about',
                        'aria-controls': 'example-tabpanel'
                      },
                      () => 'About'
                    ),
                    h(Tab, { value: 'extra', key: 'extra' }, () => 'Extra')
                  ]
                }
              ),
              h(
                TabBody,
                {
                  id: 'example-tabpanel',
                  role: 'tabpanel'
                },
                () => `Panel for ${active.value}`
              )
            ]);
        }
      })
    );

    const panel = requireEl(container, '#example-tabpanel');
    const assertSharedLinks = () => {
      const tabs = Array.from(
        container.querySelectorAll<HTMLElement>('[role="tab"]')
      );
      const sharedTabs = tabs.filter(tab => tab.textContent !== 'Extra');
      expect(sharedTabs).toHaveLength(3);
      for (const tab of sharedTabs) {
        expect(tab).toHaveAttribute('aria-controls', 'example-tabpanel');
        expect(
          container.querySelector(`#${tab.getAttribute('aria-controls')}`)
        ).toBe(panel);
      }
      const extraTab = tabs.find(tab => tab.textContent === 'Extra');
      expect(extraTab).toHaveAttribute('aria-controls', 'prefs-panel-3');
    };

    expect(requireEl(container, '#prefs-tab-0')).toHaveAttribute(
      'aria-selected',
      'true'
    );
    assertSharedLinks();

    // Switch via click across rows
    requireEl(container, '#prefs-tab-2').click();
    await nextTick();
    expect(requireEl(container, '#prefs-tab-2')).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(panel.textContent).toBe('Panel for about');
    assertSharedLinks();

    // Switch via keyboard
    const tab2 = requireEl(container, '#prefs-tab-2');
    tab2.focus();
    tab2.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })
    );
    await nextTick();
    expect(requireEl(container, '#prefs-tab-0')).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(panel.textContent).toBe('Panel for controls');
    assertSharedLinks();

    unmount();
  });

  it('activates non-native tabs via Enter and Space without double-firing native buttons', async () => {
    const onDivUpdate = vi.fn();
    const onDivChange = vi.fn();
    const { container, unmount } = mountVue(
      defineComponent({
        setup() {
          const active = ref<string | undefined>(undefined);
          return () =>
            h(
              Tabs,
              {
                modelValue: active.value,
                'onUpdate:modelValue': (next: unknown) => {
                  onDivUpdate(next);
                  active.value = String(next);
                },
                onChange: onDivChange
              },
              {
                default: () => [
                  h(
                    Tab,
                    { value: 'disabled', as: 'div', disabled: true },
                    () => 'Disabled'
                  ),
                  h(Tab, { value: 'first', as: 'div' }, () => 'First'),
                  h(Tab, { value: 'second', as: 'div' }, () => 'Second'),
                  h(
                    Tab,
                    { value: 'aria-off', as: 'div', 'aria-disabled': 'true' },
                    () => 'AriaOff'
                  ),
                  h(
                    Tab,
                    {
                      value: 'cancelled',
                      as: 'div',
                      onKeydown: (event: KeyboardEvent) =>
                        event.preventDefault()
                    },
                    () => 'Cancelled'
                  )
                ]
              }
            );
        }
      })
    );

    const tabs = Array.from(
      container.querySelectorAll<HTMLElement>('[role="tab"]')
    );
    const [disabledTab, firstTab, secondTab, ariaOffTab, cancelledTab] = tabs;
    if (
      !disabledTab ||
      !firstTab ||
      !secondTab ||
      !ariaOffTab ||
      !cancelledTab
    ) {
      throw new Error('Expected all five div tabs');
    }

    // With no initial selection, first enabled div tab is the sole tab stop.
    expect(tabs.filter(tab => tab.tabIndex === 0)).toEqual([firstTab]);
    expect(firstTab).toHaveAttribute('aria-selected', 'false');

    for (const init of [
      { key: 'Enter', isComposing: true },
      { key: ' ', keyCode: 229 }
    ]) {
      const composing = new KeyboardEvent('keydown', {
        ...init,
        bubbles: true,
        cancelable: true
      });
      expect(firstTab.dispatchEvent(composing)).toBe(true);
    }
    expect(onDivUpdate).not.toHaveBeenCalled();

    // Enter selects the first enabled div tab with exactly one update.
    firstTab.focus();
    const enterEvent = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true
    });
    firstTab.dispatchEvent(enterEvent);
    await nextTick();
    expect(enterEvent.defaultPrevented).toBe(true);
    expect(firstTab).toHaveAttribute('aria-selected', 'true');
    expect(onDivUpdate).toHaveBeenCalledTimes(1);
    expect(onDivUpdate).toHaveBeenLastCalledWith('first');
    expect(onDivChange).toHaveBeenCalledTimes(1);

    // Space selects the second div tab with exactly one update.
    secondTab.focus();
    const spaceEvent = new KeyboardEvent('keydown', {
      key: ' ',
      bubbles: true,
      cancelable: true
    });
    secondTab.dispatchEvent(spaceEvent);
    await nextTick();
    expect(spaceEvent.defaultPrevented).toBe(true);
    expect(secondTab).toHaveAttribute('aria-selected', 'true');
    expect(onDivUpdate).toHaveBeenCalledTimes(2);
    expect(onDivUpdate).toHaveBeenLastCalledWith('second');
    expect(onDivChange).toHaveBeenCalledTimes(2);

    // Disabled and aria-disabled div tabs do not activate on Enter or Space.
    for (const el of [disabledTab, ariaOffTab]) {
      for (const key of ['Enter', ' ']) {
        const ev = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true
        });
        el.dispatchEvent(ev);
        expect(ev.defaultPrevented).toBe(true);
      }
    }
    await nextTick();
    expect(onDivUpdate).toHaveBeenCalledTimes(2);
    expect(onDivChange).toHaveBeenCalledTimes(2);

    // Tab-level cancelled keydown prevents activation.
    cancelledTab.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true
      })
    );
    await nextTick();
    expect(onDivUpdate).toHaveBeenCalledTimes(2);
    expect(onDivChange).toHaveBeenCalledTimes(2);

    unmount();

    // Parent Tabs-level cancelled keydown also prevents non-native activation.
    const onParentCancelled = vi.fn();
    const cancelledMount = mountVue(
      defineComponent({
        render() {
          return h(
            Tabs,
            {
              'onUpdate:modelValue': onParentCancelled,
              onKeydown: (event: KeyboardEvent) => event.preventDefault()
            },
            {
              default: () => [h(Tab, { value: 'a', as: 'div' }, () => 'A')]
            }
          );
        }
      })
    );
    const parentCancelledTab = requireEl(
      cancelledMount.container,
      '[role="tab"]'
    );
    parentCancelledTab.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: ' ',
        bubbles: true,
        cancelable: true
      })
    );
    expect(onParentCancelled).not.toHaveBeenCalled();
    cancelledMount.unmount();

    // Native button tabs do not synthesize a duplicate click on Enter/Space.
    const onButtonUpdate = vi.fn();
    const onButtonChange = vi.fn();
    const buttonMount = mountVue(
      defineComponent({
        setup() {
          const active = ref<string | undefined>(undefined);
          return () =>
            h(
              Tabs,
              {
                modelValue: active.value,
                'onUpdate:modelValue': (next: unknown) => {
                  onButtonUpdate(next);
                  active.value = String(next);
                },
                onChange: onButtonChange
              },
              {
                default: () => [
                  h(Tab, { value: 'alpha' }, () => 'Alpha'),
                  h(Tab, { value: 'beta' }, () => 'Beta')
                ]
              }
            );
        }
      })
    );

    const [alphaBtn, betaBtn] = Array.from(
      buttonMount.container.querySelectorAll<HTMLElement>('[role="tab"]')
    );
    if (!alphaBtn || !betaBtn) {
      throw new Error('Expected native button tabs');
    }

    // Simulate browser native button activation: keydown followed by native click.
    alphaBtn.focus();
    const btnEnter = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true
    });
    alphaBtn.dispatchEvent(btnEnter);
    expect(btnEnter.defaultPrevented).toBe(false);
    alphaBtn.click();
    await nextTick();
    expect(onButtonUpdate).toHaveBeenCalledTimes(1);
    expect(onButtonUpdate).toHaveBeenLastCalledWith('alpha');
    expect(onButtonChange).toHaveBeenCalledTimes(1);

    betaBtn.focus();
    const btnSpace = new KeyboardEvent('keydown', {
      key: ' ',
      bubbles: true,
      cancelable: true
    });
    betaBtn.dispatchEvent(btnSpace);
    expect(btnSpace.defaultPrevented).toBe(false);
    betaBtn.click();
    await nextTick();
    expect(onButtonUpdate).toHaveBeenCalledTimes(2);
    expect(onButtonUpdate).toHaveBeenLastCalledWith('beta');
    expect(onButtonChange).toHaveBeenCalledTimes(2);

    buttonMount.unmount();
  });

  it('activates and navigates when keydown fires in the same millisecond as mount', async () => {
    const fixedNow = Date.now() + 10_000;
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(fixedNow);

    try {
      // Flush Vue's cachedNow microtask so mount records fixedNow via getNow().
      await Promise.resolve();

      const onUpdate = vi.fn();
      const tabKeydown = vi.fn();
      const listKeydown = vi.fn();

      const { container, unmount } = mountVue(
        defineComponent({
          setup() {
            const value = ref<string | undefined>(undefined);
            return () =>
              h(
                Tabs,
                {
                  modelValue: value.value,
                  'onUpdate:modelValue': (next: unknown) => {
                    onUpdate(next);
                    value.value = String(next);
                  },
                  onKeydown: listKeydown
                },
                {
                  default: () => [
                    h(Tab, { value: 'first', as: 'div' }, () => 'First'),
                    h(
                      Tab,
                      { value: 'second', as: 'div', onKeydown: tabKeydown },
                      () => 'Second'
                    ),
                    h(Tab, { value: 'third', as: 'div' }, () => 'Third')
                  ]
                }
              );
          }
        })
      );

      const [firstTab, secondTab, thirdTab] = Array.from(
        container.querySelectorAll<HTMLElement>('[role="tab"]')
      );
      if (!firstTab || !secondTab || !thirdTab) {
        throw new Error('Expected three div tabs');
      }

      // Same-millisecond Enter on a non-native tab with no custom onKeydown.
      firstTab.focus();
      const enterEvent = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true
      });
      firstTab.dispatchEvent(enterEvent);
      await nextTick();
      expect(enterEvent.defaultPrevented).toBe(true);
      expect(firstTab).toHaveAttribute('aria-selected', 'true');
      expect(onUpdate).toHaveBeenLastCalledWith('first');
      expect(listKeydown).toHaveBeenCalledTimes(1);

      // Same-millisecond Space on a non-native tab that ALSO has a Vue onKeydown listener.
      secondTab.focus();
      const spaceEvent = new KeyboardEvent('keydown', {
        key: ' ',
        bubbles: true,
        cancelable: true
      });
      secondTab.dispatchEvent(spaceEvent);
      await nextTick();
      expect(spaceEvent.defaultPrevented).toBe(true);
      expect(secondTab).toHaveAttribute('aria-selected', 'true');
      expect(onUpdate).toHaveBeenLastCalledWith('second');
      expect(tabKeydown).toHaveBeenCalledTimes(1);
      expect(listKeydown).toHaveBeenCalledTimes(2);

      // Same-millisecond ArrowRight navigation from a tab with a Vue onKeydown listener.
      const arrowEvent = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true,
        cancelable: true
      });
      secondTab.dispatchEvent(arrowEvent);
      await nextTick();
      expect(arrowEvent.defaultPrevented).toBe(true);
      expect(thirdTab).toHaveFocus();
      expect(thirdTab).toHaveAttribute('aria-selected', 'true');
      expect(onUpdate).toHaveBeenLastCalledWith('third');
      expect(tabKeydown).toHaveBeenCalledTimes(2);
      expect(listKeydown).toHaveBeenCalledTimes(3);

      unmount();
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('preserves Vue component instance surface and infers narrow selection types', async () => {
    type TabId = 'controls' | 'variants' | 'themes' | 'printer';

    expectTypeOf<
      InstanceType<typeof Tabs>['$props']['modelValue']
    >().toEqualTypeOf<unknown>();
    expectTypeOf<InstanceType<typeof Tabs>['$emit']>().toEqualTypeOf<
      ((event: 'update:modelValue', value: unknown) => void) &
        ((event: 'change', value: unknown, mouseEvent: MouseEvent) => void)
    >();
    expectTypeOf<
      InstanceType<typeof Tab>['$props']['value']
    >().toEqualTypeOf<unknown>();
    expectTypeOf<InstanceType<typeof Tab>['$emit']>().toEqualTypeOf<
      (event: 'select', value: unknown, mouseEvent: MouseEvent) => void
    >();

    const selected = ref<TabId>('controls');
    const tabsRef = ref<InstanceType<typeof Tabs> | null>(null);
    const tabRef = ref<InstanceType<typeof Tab> | null>(null);
    const changes: TabId[] = [];

    const { container, unmount } = mountVue(
      defineComponent({
        setup() {
          return () =>
            h(
              Tabs,
              {
                ref: tabsRef,
                modelValue: selected.value,
                'onUpdate:modelValue': (next: unknown) => {
                  selected.value = next as TabId;
                },
                onChange: (next: unknown) => {
                  changes.push(next as TabId);
                }
              },
              {
                default: () => [
                  h(Tab, { ref: tabRef, value: 'controls' }, () => 'Controls'),
                  h(Tab, { value: 'variants' }, () => 'Variants')
                ]
              }
            );
        }
      })
    );

    try {
      expect(tabsRef.value).not.toBeNull();
      expect(tabsRef.value?.$el).toBeInstanceOf(HTMLElement);
      expect(tabRef.value).not.toBeNull();
      expect(tabRef.value?.$el).toBeInstanceOf(HTMLElement);

      const tabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
      tabs[1]?.click();
      await nextTick();

      expect(selected.value).toBe('variants');
      expect(changes).toEqual(['variants']);
    } finally {
      unmount();
    }

    const verifyGenericConstructorInference = (
      current: TabId,
      maybeCurrent: TabId | undefined
    ) => {
      // @ts-expect-error Tabs is a component options object, not a callable function
      Tabs({ modelValue: current });
      // @ts-expect-error Tab is a component options object, not a callable function
      Tab({ value: current });

      const tabsFromModel = new Tabs({
        modelValue: current,
        'onUpdate:modelValue': next => {
          expectTypeOf(next).toEqualTypeOf<TabId>();
        },
        onChange: (next, event) => {
          expectTypeOf(next).toEqualTypeOf<TabId>();
          expectTypeOf(event).toEqualTypeOf<MouseEvent>();
        }
      });
      expectTypeOf(tabsFromModel.$props.modelValue).toEqualTypeOf<
        TabId | undefined
      >();

      new Tabs({
        value: current,
        onChange: (next, event) => {
          expectTypeOf(next).toEqualTypeOf<TabId>();
          expectTypeOf(event).toEqualTypeOf<MouseEvent>();
        }
      });

      new Tabs({
        modelValue: maybeCurrent,
        'onUpdate:modelValue': next => {
          expectTypeOf(next).toEqualTypeOf<TabId | undefined>();
        }
      });

      new Tab({
        value: current,
        onSelect: (next, event) => {
          expectTypeOf(next).toEqualTypeOf<TabId>();
          expectTypeOf(event).toEqualTypeOf<MouseEvent>();
        }
      });

      new Tabs({
        // @ts-expect-error mismatched handler parameter type (number vs TabId)
        modelValue: current,
        onChange: (_: number) => {}
      });

      new Tabs({
        // @ts-expect-error mismatched handler parameter type (too narrow for TabId)
        modelValue: current,
        'onUpdate:modelValue': (_: 'controls') => {}
      });

      new Tab({
        // @ts-expect-error mismatched handler parameter type (number vs TabId)
        value: current,
        onSelect: (_: number) => {}
      });
    };

    expect(typeof verifyGenericConstructorInference).toBe('function');

    const app = createApp({});
    app.component('Kit95Tabs', Tabs);
    app.component('Kit95Tab', Tab);
    expect(app.component('Kit95Tabs')).toBe(Tabs);
    expect(app.component('Kit95Tab')).toBe(Tab);
  });
});
