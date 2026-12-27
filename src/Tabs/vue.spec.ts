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

describe('Vue Tabs adapter (react95/tabs/vue)', () => {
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

    expect(list).toHaveClass('react95-tabs', 'list');
    expect(list).not.toHaveAttribute('data-multi-row');
    expect(tabA).toHaveClass('react95-tab', 'item');
    expect(tabA).toHaveAttribute('aria-selected', 'true');
    expect(tabA).toHaveAttribute('aria-controls', 'panel-a');
    expect(tabA.tabIndex).toBe(0);
    expect(tabA).not.toHaveAttribute('value');
    expect(panel.tagName).toBe('SECTION');
    expect(panel).toHaveClass('react95-tab-body', 'body');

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
    const spy = vi.spyOn(list, 'insertBefore').mockImplementation(((
      node: Node,
      child: Node | null
    ) => {
      const active = document.activeElement;
      const result = originalInsertBefore(node, child);
      if (active instanceof HTMLElement && node.contains(active)) {
        active.blur();
      }
      return result;
    }) as typeof list.insertBefore);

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
                            disabled: item.disabled,
                            ...(item.href
                              ? {
                                  onClick: (event: MouseEvent) =>
                                    event.preventDefault()
                                }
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
});
