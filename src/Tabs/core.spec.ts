import {
  TABS_CLASS_NAMES,
  createTabsController,
  createTabsState,
  getTabAttributes,
  getTabPanelAttributes,
  getTabRowAttributes,
  getTabsListAttributes,
  handleTabKeyDown,
  isTabDisabled,
  isTabEnabled,
  resolveNextTab
} from './core';

function requireEl(parent: ParentNode, selector: string): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`Expected element matching ${selector}`);
  }
  return el;
}

describe('Tabs behavior', () => {
  describe('createTabsState', () => {
    it('chunks items into logical rows, moves selected row to bottom, and sets roving tabIndex', () => {
      const items = [
        { value: 'a' },
        { value: 'b', disabled: true },
        { value: 'c' },
        { value: 'd' },
        { value: 'e', ariaDisabled: 'true' as const },
        { value: 'f' }
      ];

      const state = createTabsState({ items, value: 'a', rows: 2 });

      expect(state.tabs[0]).not.toHaveProperty('id');
      expect(state.tabs[0]).not.toHaveProperty('panelId');
      expect(state.isMultiRow).toBe(true);
      expect(state.rowCount).toBe(2);
      expect(state.logicalRows.map(row => row.index)).toEqual([0, 1]);
      expect(state.logicalRows[0]?.tabs.map(tab => tab.value)).toEqual([
        'a',
        'b',
        'c'
      ]);
      expect(state.logicalRows[1]?.tabs.map(tab => tab.value)).toEqual([
        'd',
        'e',
        'f'
      ]);

      // Selected tab 'a' is in row 0, so row 0 moves to the bottom visually.
      expect(state.orderedRows.map(row => row.index)).toEqual([1, 0]);
      expect(state.selectedTab?.value).toBe('a');
      expect(state.focusableTab?.value).toBe('a');
      expect(
        state.tabs.filter(tab => tab.tabIndex === 0).map(tab => tab.value)
      ).toEqual(['a']);
      expect(state.tabs.find(tab => tab.value === 'b')?.enabled).toBe(false);
      expect(state.tabs.find(tab => tab.value === 'e')?.enabled).toBe(false);
    });

    it('falls back roving tabIndex to first enabled tab and handles all-disabled lists', () => {
      const fallback = createTabsState({
        items: [
          { value: 'a', disabled: true },
          { value: 'b', hidden: true },
          { value: 'c' }
        ],
        value: 'a'
      });
      expect(fallback.focusableTab?.value).toBe('c');
      expect(fallback.tabs.map(tab => tab.tabIndex)).toEqual([-1, -1, 0]);

      const allDisabled = createTabsState({
        items: [
          { value: 'a', disabled: true },
          { value: 'b', ariaDisabled: true }
        ],
        value: 'a'
      });
      expect(allDisabled.focusableTab).toBeUndefined();
      expect(allDisabled.tabs.map(tab => tab.tabIndex)).toEqual([-1, -1]);
    });

    it('generates linked tab and panel IDs when idPrefix is provided', () => {
      const state = createTabsState({
        items: [{ value: 'one' }, { value: 'two' }],
        value: 'one',
        idPrefix: 'settings'
      });
      const first = state.tabs[0];
      const second = state.tabs[1];
      const firstRow = state.orderedRows[0];
      if (!first || !second || !firstRow) {
        throw new Error('Expected two tabs and one row');
      }

      expect(getTabsListAttributes(state)).toEqual({ role: 'tablist' });
      expect(getTabsListAttributes(state, { styled: true })).toEqual({
        role: 'tablist',
        class: TABS_CLASS_NAMES.list
      });
      expect(getTabRowAttributes(firstRow)).toEqual({
        'data-row-index': '0'
      });
      expect(getTabAttributes(first)).toEqual({
        role: 'tab',
        id: 'settings-tab-0',
        type: 'button',
        'aria-selected': 'true',
        'aria-controls': 'settings-panel-0',
        tabindex: 0
      });
      expect(getTabPanelAttributes(first)).toEqual({
        role: 'tabpanel',
        id: 'settings-panel-0',
        'aria-labelledby': 'settings-tab-0'
      });
      expect(getTabPanelAttributes(second)).toEqual({
        role: 'tabpanel',
        id: 'settings-panel-1',
        'aria-labelledby': 'settings-tab-1',
        hidden: true
      });
    });

    it('supports disabled and enabled predicates consistently', () => {
      expect(isTabDisabled({ disabled: true })).toBe(true);
      expect(isTabDisabled({ ariaDisabled: 'true' })).toBe(true);
      expect(isTabDisabled({ ariaDisabled: true })).toBe(true);
      expect(isTabDisabled({ ariaDisabled: 'false' })).toBe(false);
      expect(isTabEnabled({ hidden: true })).toBe(false);
      expect(isTabEnabled({})).toBe(true);
    });

    it('keeps aria-disabled-only native buttons programmatically focusable without emitting disabled', () => {
      const state = createTabsState({
        items: [{ value: 'a' }, { value: 'b', ariaDisabled: 'true' as const }],
        value: 'a'
      });
      const ariaOnlyTab = state.tabs[1];
      if (!ariaOnlyTab) {
        throw new Error('Expected second tab');
      }
      const attrs = getTabAttributes(ariaOnlyTab, { nativeButton: true });
      expect(attrs['aria-disabled']).toBe('true');
      expect(attrs.disabled).toBeUndefined();
      expect(attrs['data-disabled']).toBeUndefined();
    });
  });

  describe('resolveNextTab', () => {
    it('matches values when restored state has separate copies of the tabs', () => {
      const state = createTabsState({
        items: [{ value: 'a' }, { value: 'b' }, { value: 'c' }],
        rows: 2,
        value: 'a'
      });
      const restored = { ...state, tabs: structuredClone(state.tabs) };
      expect(resolveNextTab(restored, 'a', 'ArrowRight')?.value).toBe('b');
      expect(resolveNextTab(restored, 'b', 'ArrowDown')?.value).toBe('c');
    });

    it('navigates across logical rows, RTL direction, and skips disabled tabs', () => {
      const state = createTabsState({
        items: [
          { value: 'A' },
          { value: 'B', disabled: true },
          { value: 'C' },
          { value: 'D' },
          { value: 'E', ariaDisabled: 'true' as const },
          { value: 'F' }
        ],
        value: 'A',
        rows: 2
      });

      expect(resolveNextTab(state, 'A', 'ArrowRight')?.value).toBe('C');
      expect(resolveNextTab(state, 'C', 'ArrowRight')?.value).toBe('D');
      expect(resolveNextTab(state, 'D', 'ArrowUp')?.value).toBe('A');
      expect(resolveNextTab(state, 'A', 'ArrowLeft')?.value).toBe('F');
      expect(
        resolveNextTab(state, 'A', 'ArrowLeft', { direction: 'rtl' })?.value
      ).toBe('C');
      expect(resolveNextTab(state, 'F', 'ArrowDown')?.value).toBe('C');
      expect(resolveNextTab(state, 'D', 'Home')?.value).toBe('A');
      expect(resolveNextTab(state, 'A', 'End')?.value).toBe('F');
    });

    it('ignores vertical arrows on single-row horizontal tabs and allows them when vertical', () => {
      const horizontal = createTabsState({
        items: [{ value: 'a' }, { value: 'b' }],
        value: 'a'
      });
      expect(resolveNextTab(horizontal, 'a', 'ArrowDown')).toBeUndefined();

      const vertical = createTabsState({
        items: [{ value: 'a' }, { value: 'b' }],
        value: 'a',
        orientation: 'vertical'
      });
      expect(resolveNextTab(vertical, 'a', 'ArrowDown')?.value).toBe('b');
      expect(resolveNextTab(vertical, 'a', 'ArrowUp')?.value).toBe('b');
    });
  });

  describe('handleTabKeyDown DOM resilience', () => {
    it('reads vertical orientation from markup without ARIA property reflection', () => {
      const list = document.createElement('div');
      list.setAttribute('role', 'tablist');
      list.setAttribute('aria-orientation', 'vertical');
      Object.defineProperty(list, 'ariaOrientation', { value: undefined });
      list.innerHTML = `
        <button role="tab">One</button>
        <button role="tab">Two</button>
      `;
      document.body.appendChild(list);
      try {
        list.addEventListener('keydown', handleTabKeyDown);
        requireEl(list, 'button').dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
        );
        expect(list.lastElementChild).toHaveFocus();
      } finally {
        list.remove();
      }
    });

    it('restores focus by value after replacement but stops after a new pointer action', async () => {
      const list = document.createElement('div');
      list.setAttribute('role', 'tablist');
      list.innerHTML = `
        <button role="tab" aria-selected="true">One</button>
        <button role="tab" data-tab-value="two">Two</button>
      `;
      document.body.appendChild(list);
      try {
        list.addEventListener('keydown', handleTabKeyDown);
        const first = requireEl(list, '[aria-selected="true"]');
        const second = requireEl(list, '[data-tab-value="two"]');
        second.addEventListener('click', () =>
          second.replaceWith(second.cloneNode(true))
        );
        first.focus();
        first.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
        );
        const replacement = requireEl(list, '[data-tab-value="two"]');
        expect(replacement).not.toBe(second);
        expect(replacement).toHaveFocus();

        document.dispatchEvent(new Event('pointerdown'));
        replacement.blur();
        await Promise.resolve();
        expect(document.body).toHaveFocus();
      } finally {
        list.remove();
      }
    });

    it('navigates flat role=tab children without .kit95-tab-row wrappers', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <div role="tablist">
          <button role="tab" tabindex="0">One</button>
          <button role="tab" disabled tabindex="-1">Disabled</button>
          <button role="tab" tabindex="-1">Two</button>
          <button role="tab" tabindex="-1">Three</button>
        </div>
      `;
      document.body.appendChild(container);
      const list = requireEl(container, '[role="tablist"]');
      const tabs = Array.from(
        container.querySelectorAll<HTMLElement>('[role="tab"]')
      );
      const [one, , two, three] = tabs;
      if (!one || !two || !three) {
        throw new Error('Expected flat tabs');
      }
      const clicked: string[] = [];
      for (const tab of tabs) {
        tab.addEventListener('click', () => clicked.push(tab.textContent));
      }
      list.addEventListener('keydown', handleTabKeyDown);

      one.focus();
      one.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      );
      expect(two).toHaveFocus();
      expect(clicked).toEqual(['Two']);

      two.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true })
      );
      expect(three).toHaveFocus();
      expect(clicked).toEqual(['Two', 'Three']);

      container.remove();
    });

    it('navigates headless [data-row-index] rows without .kit95-tab-row and isolates nested tablists', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <div role="tablist" id="outer">
          <div data-row-index="1">
            <button role="tab" id="r1c0" tabindex="-1">R1C0</button>
          </div>
          <div data-row-index="0">
            <button role="tab" id="r0c0" tabindex="0">R0C0</button>
            <div role="tablist" id="inner">
              <button role="tab" id="inner0" tabindex="0">Inner0</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(container);
      const outer = requireEl(container, '#outer');
      const r0c0 = requireEl(container, '#r0c0');
      const r1c0 = requireEl(container, '#r1c0');
      outer.addEventListener('keydown', handleTabKeyDown);

      r0c0.focus();
      r0c0.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      expect(r1c0).toHaveFocus();

      container.remove();
    });

    it('restores focus and supports repeated ArrowDown after microtask keyed row reordering drops focus to body', async () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <div role="tablist">
          <div data-row-index="1">
            <button role="tab" data-tab-value="c" tabindex="-1">C</button>
          </div>
          <div data-row-index="0">
            <button role="tab" data-tab-value="a" aria-selected="true" tabindex="0">A</button>
          </div>
        </div>
      `;
      document.body.appendChild(container);
      const list = requireEl(container, '[role="tablist"]');
      const row0 = requireEl(list, '[data-row-index="0"]');
      const row1 = requireEl(list, '[data-row-index="1"]');
      const tabA = requireEl(list, '[data-tab-value="a"]');
      const tabC = requireEl(list, '[data-tab-value="c"]');

      const reorderLikeSvelteKeyedEach = (selectedRow: HTMLElement) => {
        // Simulate Svelte 5 microtask keyed row reorder + Chromium blur-to-body on insertBefore.
        queueMicrotask(() => {
          const active = document.activeElement;
          list.appendChild(selectedRow);
          if (active instanceof HTMLElement && selectedRow.contains(active)) {
            active.blur();
          }
        });
      };

      tabA.addEventListener('click', () => {
        tabA.setAttribute('aria-selected', 'true');
        tabC.setAttribute('aria-selected', 'false');
        reorderLikeSvelteKeyedEach(row0);
      });
      tabC.addEventListener('click', () => {
        tabC.setAttribute('aria-selected', 'true');
        tabA.setAttribute('aria-selected', 'false');
        reorderLikeSvelteKeyedEach(row1);
      });
      list.addEventListener('keydown', handleTabKeyDown);

      tabA.focus();
      tabA.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(tabC).toHaveFocus();
      expect(list.lastElementChild).toBe(row1);

      // Repeated ArrowDown must still work from tabC back to tabA.
      tabC.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(tabA).toHaveFocus();
      expect(list.lastElementChild).toBe(row0);

      container.remove();
    });
  });

  describe('createTabsController (plain HTML)', () => {
    it('manages selection, ARIA state, multi-row reordering, panels, and cleanup without any framework', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div id="list" role="tablist">
          <button id="t-gen" role="tab" data-tab-value="general">General</button>
          <button id="t-disp" role="tab" data-tab-value="display">Display</button>
          <button id="t-snd" role="tab" data-tab-value="sound">Sound</button>
          <div id="t-prt" role="tab" data-tab-value="printer" data-disabled>Printer</div>
        </div>
        <div id="p-gen" data-tab-panel="general">General panel</div>
        <div id="p-disp" data-tab-panel="display">Display panel</div>
        <div id="p-snd" data-tab-panel="sound">Sound panel</div>
        <div id="p-prt" data-tab-panel="printer">Printer panel</div>
      `;
      document.body.appendChild(root);

      const list = requireEl(root, '#list');
      const onChange = vi.fn();
      const controller = createTabsController(list, {
        rows: 2,
        onChange
      });

      const tabGen = requireEl(root, '#t-gen');
      const tabSnd = requireEl(root, '#t-snd');
      const tabPrt = requireEl(root, '#t-prt');
      const panelGen = requireEl(root, '#p-gen');
      const panelSnd = requireEl(root, '#p-snd');

      expect(controller.getValue()).toBe('general');
      expect(list).toHaveAttribute('data-multi-row', 'true');
      expect(tabGen).toHaveAttribute('aria-selected', 'true');
      expect(tabGen.tabIndex).toBe(0);
      expect(tabGen).toHaveAttribute('aria-controls', 'p-gen');
      expect(panelGen.hidden).toBe(false);
      expect(panelGen).toHaveAttribute('aria-labelledby', 't-gen');
      expect(panelSnd.hidden).toBe(true);
      // Row 0 contains 'general', so row 0 is at the bottom.
      expect(list.lastElementChild).toHaveAttribute('data-row-index', '0');

      // Disabled non-button tab blocks mousedown and click.
      const mousedown = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true
      });
      tabPrt.dispatchEvent(mousedown);
      expect(mousedown.defaultPrevented).toBe(true);
      tabPrt.click();
      expect(onChange).not.toHaveBeenCalled();
      expect(controller.getValue()).toBe('general');

      // Keyboard ArrowDown moves to row 1 ('sound'), reorders row 1 to bottom, and syncs panels.
      tabGen.focus();
      tabGen.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      expect(controller.getValue()).toBe('sound');
      expect(tabSnd).toHaveFocus();
      expect(tabSnd).toHaveAttribute('aria-selected', 'true');
      expect(tabSnd.tabIndex).toBe(0);
      expect(tabGen.tabIndex).toBe(-1);
      expect(panelGen.hidden).toBe(true);
      expect(panelSnd.hidden).toBe(false);
      expect(list.lastElementChild).toHaveAttribute('data-row-index', '1');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0]?.[0]).toBe('sound');

      // Programmatic select & destroy.
      expect(controller.select('printer')).toBe(false);
      expect(controller.select('display', { focus: true })).toBe(true);
      expect(controller.getValue()).toBe('display');

      controller.destroy();
      tabGen.click();
      expect(controller.getValue()).toBe('display');

      root.remove();
    });

    it('handles unmarked tablists, unmarked tabs, shared panels, appended multi-row tabs, and re-enabled tabs', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div id="unmarked">
          <button role="tab" aria-controls="shared-panel">First</button>
          <button role="tab" aria-controls="shared-panel" disabled>Second</button>
          <div role="tab" aria-controls="shared-panel" data-disabled>Third</div>
        </div>
        <div id="shared-panel">Shared content</div>
      `;
      document.body.appendChild(root);

      const list = requireEl(root, '#unmarked');
      const panel = requireEl(root, '#shared-panel');
      const initialTabs = Array.from(
        list.querySelectorAll<HTMLElement>('[role="tab"]')
      );
      const [first, second, third] = initialTabs;
      if (!first || !second || !third) {
        throw new Error('Expected three tabs');
      }
      const controller = createTabsController(list, { rows: 2 });

      // Unmarked tablist gets role="tablist" and unmarked tabs get distinct index values.
      expect(list).toHaveAttribute('role', 'tablist');
      expect(controller.getValue()).toBe('0');
      expect(first).toHaveAttribute('aria-selected', 'true');
      expect(second).toHaveAttribute('aria-selected', 'false');
      expect(third).toHaveAttribute('aria-selected', 'false');
      // Shared panel stays visible when an earlier tab is selected.
      expect(panel.hidden).toBe(false);

      // Re-enabling both native disabled button and data-disabled non-button works after sync().
      second.removeAttribute('disabled');
      third.removeAttribute('data-disabled');
      controller.sync();
      second.click();
      expect(controller.getValue()).toBe('1');
      expect(panel.hidden).toBe(false);

      third.click();
      expect(controller.getValue()).toBe('2');
      expect(third).not.toHaveAttribute('aria-disabled');
      expect(panel.hidden).toBe(false);

      // Appending a new tab directly to a multi-row tablist is picked up by sync().
      const fourth = document.createElement('button');
      fourth.setAttribute('role', 'tab');
      fourth.textContent = 'Fourth';
      list.appendChild(fourth);
      controller.sync();
      fourth.click();
      expect(controller.getValue()).toBe('3');
      expect(fourth).toHaveAttribute('aria-selected', 'true');

      controller.destroy();
      root.remove();
    });

    it('preserves logical column order across syncs when a multi-row tab is removed', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div role="tablist" id="list">
          <button role="tab" data-tab-value="a">A</button>
          <button role="tab" data-tab-value="b">B</button>
          <button role="tab" data-tab-value="c">C</button>
          <button role="tab" data-tab-value="d">D</button>
          <button role="tab" data-tab-value="e">E</button>
        </div>
      `;
      document.body.appendChild(root);

      const list = requireEl(root, '#list');
      const controller = createTabsController(list, { rows: 2, value: 'a' });

      const tabA = requireEl(list, '[data-tab-value="a"]');
      const tabD = requireEl(list, '[data-tab-value="d"]');
      tabD.remove();
      controller.sync();

      const getRowValues = (rowIndex: number) =>
        Array.from(
          requireEl(list, `[data-row-index="${rowIndex}"]`).children
        ).map(el => (el as HTMLElement).dataset['tabValue']);

      expect(getRowValues(0)).toEqual(['a', 'b']);
      expect(getRowValues(1)).toEqual(['c', 'e']);

      // Second sync keeps identical logical and DOM order.
      controller.sync();
      expect(getRowValues(0)).toEqual(['a', 'b']);
      expect(getRowValues(1)).toEqual(['c', 'e']);

      tabA.focus();
      tabA.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      expect(controller.getValue()).toBe('c');

      controller.destroy();
      root.remove();
    });

    it('hides orphaned panels when the selected tab is removed while preserving shared panels', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div role="tablist" id="list">
          <button role="tab" data-tab-value="a" aria-controls="panel-a">A</button>
          <button role="tab" data-tab-value="b" aria-controls="panel-shared">B</button>
          <button role="tab" data-tab-value="c" aria-controls="panel-shared">C</button>
        </div>
        <div id="panel-a">Panel A</div>
        <div id="panel-shared">Shared Panel</div>
      `;
      document.body.appendChild(root);

      const list = requireEl(root, '#list');
      const panelA = requireEl(root, '#panel-a');
      const panelShared = requireEl(root, '#panel-shared');
      const controller = createTabsController(list, { value: 'a' });

      expect(panelA.hidden).toBe(false);
      expect(panelShared.hidden).toBe(true);

      // Removing selected tab A leaves panel-a mounted; sync() must hide it.
      requireEl(list, '[data-tab-value="a"]').remove();
      controller.sync();
      expect(controller.getValue()).toBe('b');
      expect(panelA.hidden).toBe(true);
      expect(panelShared.hidden).toBe(false);

      // Removing selected tab B falls back to C, which shares panel-shared.
      requireEl(list, '[data-tab-value="b"]').remove();
      controller.sync();
      expect(controller.getValue()).toBe('c');
      expect(panelShared.hidden).toBe(false);

      controller.destroy();
      root.remove();
    });

    it('strips and restores href on disabled anchor tabs and handles SVG icon click targets', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div role="tablist" id="list">
          <a role="tab" data-tab-value="home" href="#home">Home</a>
          <a role="tab" data-tab-value="docs" href="#docs" aria-disabled="true">
            <svg viewBox="0 0 10 10"><path id="disabled-path" d="M0 0h10v10H0z" /></svg>
          </a>
          <button role="tab" data-tab-value="settings">
            <svg viewBox="0 0 10 10"><path id="enabled-path" d="M0 0h10v10H0z" /></svg>
          </button>
        </div>
      `;
      document.body.appendChild(root);

      const list = requireEl(root, '#list');
      const docsLink = requireEl(list, '[data-tab-value="docs"]');
      const disabledPath = root.querySelector('#disabled-path');
      const enabledPath = root.querySelector('#enabled-path');
      if (!disabledPath || !enabledPath) {
        throw new Error('Expected SVG paths');
      }

      const controller = createTabsController(list, { value: 'home' });

      // Disabled anchor loses href so middle-click cannot navigate.
      expect(docsLink).not.toHaveAttribute('href');

      // Clicking an SVG path inside a disabled tab is prevented and does not select.
      const disabledClick = new MouseEvent('click', {
        bubbles: true,
        cancelable: true
      });
      disabledPath.dispatchEvent(disabledClick);
      expect(disabledClick.defaultPrevented).toBe(true);
      expect(controller.getValue()).toBe('home');

      enabledPath.addEventListener('click', event => event.preventDefault(), {
        once: true
      });
      enabledPath.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true })
      );
      expect(controller.getValue()).toBe('home');

      // Clicking an SVG path inside an enabled tab selects that tab.
      enabledPath.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true })
      );
      expect(controller.getValue()).toBe('settings');

      // Re-enabling the anchor restores its href on sync().
      docsLink.removeAttribute('aria-disabled');
      controller.sync();
      expect(docsLink).toHaveAttribute('href', '#docs');

      controller.destroy();
      root.remove();
    });

    it('ignores keyboard events originating from an uncontrolled nested tablist', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div role="tablist" id="outer">
          <button role="tab" data-tab-value="outer-1">Outer 1</button>
          <button role="tab" data-tab-value="outer-2">Outer 2</button>
          <div role="tablist" id="inner">
            <button role="tab" id="inner-1">Inner 1</button>
            <button role="tab" id="inner-2">Inner 2</button>
          </div>
        </div>
      `;
      document.body.appendChild(root);

      const outer = requireEl(root, '#outer');
      const inner1 = requireEl(root, '#inner-1');
      const inner2 = requireEl(root, '#inner-2');
      const inner2Click = vi.fn();
      inner2.addEventListener('click', inner2Click);

      const controller = createTabsController(outer, { value: 'outer-1' });

      inner1.focus();
      inner1.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      );
      expect(inner2Click).not.toHaveBeenCalled();
      expect(controller.getValue()).toBe('outer-1');

      controller.destroy();
      root.remove();
    });

    it('clears aria-orientation="vertical" when initialized with horizontal orientation', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div role="tablist" id="list" aria-orientation="vertical">
          <button role="tab" data-tab-value="a">A</button>
          <button role="tab" data-tab-value="b">B</button>
        </div>
      `;
      document.body.appendChild(root);

      const list = requireEl(root, '#list');
      const controller = createTabsController(list, {
        orientation: 'horizontal',
        value: 'a'
      });

      expect(list).not.toHaveAttribute('aria-orientation', 'vertical');

      const tabA = requireEl(list, '[data-tab-value="a"]');
      tabA.focus();
      tabA.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      expect(controller.getValue()).toBe('a');

      tabA.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      );
      expect(controller.getValue()).toBe('b');

      controller.destroy();
      root.remove();
    });

    it('restores controller-owned attributes on destroy without overwriting author changes and supports reinitialization', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div role="tablist" id="list">
          <a role="tab" data-tab-value="home" href="#home">Home</a>
          <a role="tab" data-tab-value="docs" data-disabled href="#docs">Docs</a>
          <a role="tab" data-tab-value="custom" data-disabled href="#orig">Custom</a>
        </div>
      `;
      document.body.appendChild(root);

      const list = requireEl(root, '#list');
      const docsLink = requireEl(list, '[data-tab-value="docs"]');
      const customLink = requireEl(list, '[data-tab-value="custom"]');

      const firstController = createTabsController(list, { value: 'home' });
      expect(docsLink).toHaveAttribute('aria-disabled', 'true');
      expect(docsLink).not.toHaveAttribute('href');
      expect(customLink).toHaveAttribute('aria-disabled', 'true');
      expect(customLink).not.toHaveAttribute('href');

      // Author edits customLink before teardown; destroy() must preserve author changes.
      customLink.setAttribute('href', '#author-override');
      customLink.setAttribute('aria-disabled', 'false');

      firstController.destroy();
      expect(docsLink).not.toHaveAttribute('aria-disabled');
      expect(docsLink).toHaveAttribute('href', '#docs');
      expect(customLink).toHaveAttribute('href', '#author-override');
      expect(customLink).toHaveAttribute('aria-disabled', 'false');

      // Remove data-disabled and reinitialize on the same DOM nodes.
      docsLink.removeAttribute('data-disabled');
      const secondController = createTabsController(list, { value: 'home' });
      expect(docsLink).not.toHaveAttribute('aria-disabled');
      expect(docsLink).toHaveAttribute('href', '#docs');
      docsLink.click();
      expect(secondController.getValue()).toBe('docs');

      secondController.destroy();
      root.remove();
    });

    it('isolates panels across two sibling tablists under one parent and releases orphaned panels', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <div id="shared-parent">
          <div role="tablist" id="list-1">
            <button role="tab" data-tab-value="general" aria-controls="p1-gen">Gen 1</button>
            <button role="tab" data-tab-value="extra" aria-controls="p1-ext">Ext 1</button>
          </div>
          <div id="p1-gen" data-tab-panel="general">P1 General</div>
          <div id="p1-ext" data-tab-panel="extra">P1 Extra</div>

          <div role="tablist" id="list-2">
            <button role="tab" data-tab-value="general" aria-controls="p2-gen">Gen 2</button>
            <button role="tab" data-tab-value="extra" aria-controls="p2-ext">Ext 2</button>
          </div>
          <div id="p2-gen" data-tab-panel="general">P2 General</div>
          <div id="p2-ext" data-tab-panel="extra">P2 Extra</div>
        </div>
      `;
      document.body.appendChild(root);

      const list1 = requireEl(root, '#list-1');
      const list2 = requireEl(root, '#list-2');
      const p1Gen = requireEl(root, '#p1-gen');
      const p1Ext = requireEl(root, '#p1-ext');
      const p2Gen = requireEl(root, '#p2-gen');
      const p2Ext = requireEl(root, '#p2-ext');

      const c1 = createTabsController(list1, { value: 'general' });
      const c2 = createTabsController(list2, { value: 'general' });

      expect(p1Gen.hidden).toBe(false);
      expect(p1Ext.hidden).toBe(true);
      expect(p2Gen.hidden).toBe(false);
      expect(p2Ext.hidden).toBe(true);

      // Switching list 1 must not hide list 2's panel with the same data-tab-value.
      c1.select('extra');
      expect(p1Gen.hidden).toBe(true);
      expect(p1Ext.hidden).toBe(false);
      expect(p2Gen.hidden).toBe(false);
      expect(p2Ext.hidden).toBe(true);

      // Orphan p1-ext from list 1 (hides it and releases it from list 1's managedPanels),
      // then reassign p1-ext to list 2 and verify subsequent list 1 syncs do not re-hide it.
      requireEl(list1, '[data-tab-value="extra"]').remove();
      c1.sync();
      expect(p1Ext.hidden).toBe(true);

      const adoptedTab = document.createElement('button');
      adoptedTab.setAttribute('role', 'tab');
      adoptedTab.dataset['tabValue'] = 'adopted';
      adoptedTab.setAttribute('aria-controls', 'p1-ext');
      adoptedTab.textContent = 'Adopted';
      list2.appendChild(adoptedTab);
      c2.sync();
      c2.select('adopted');
      expect(p1Ext.hidden).toBe(false);

      // Later sync on list 1 must not hide the panel now owned by list 2.
      c1.sync();
      expect(p1Ext.hidden).toBe(false);

      c1.destroy();
      c2.destroy();
      root.remove();
    });

    it('preserves restoration state for off-document lists and restores removed tabs before forgetting them', () => {
      // Case 1: initialized off-document, then mounted and re-enabled.
      const detached = document.createElement('div');
      detached.innerHTML = `
        <div role="tablist" id="detached-list">
          <a role="tab" data-tab-value="home" href="#home">Home</a>
          <a role="tab" data-tab-value="docs" data-disabled href="#docs">Docs</a>
        </div>
      `;
      const detachedList = requireEl(detached, '#detached-list');
      const docsLink = requireEl(detachedList, '[data-tab-value="docs"]');

      const controller = createTabsController(detachedList, { value: 'home' });
      expect(detachedList.isConnected).toBe(false);
      expect(docsLink).toHaveAttribute('aria-disabled', 'true');
      expect(docsLink).not.toHaveAttribute('href');

      document.body.appendChild(detached);
      docsLink.removeAttribute('data-disabled');
      controller.sync();
      expect(docsLink).not.toHaveAttribute('aria-disabled');
      expect(docsLink).toHaveAttribute('href', '#docs');
      docsLink.click();
      expect(controller.getValue()).toBe('docs');

      // Case 2: disabled tab temporarily removed, synced, and reinserted enabled.
      docsLink.setAttribute('data-disabled', '');
      controller.sync();
      expect(docsLink).toHaveAttribute('aria-disabled', 'true');
      expect(docsLink).not.toHaveAttribute('href');

      docsLink.remove();
      controller.sync();
      // Controller-owned attributes are restored before forgetting the removed tab.
      expect(docsLink).not.toHaveAttribute('aria-disabled');
      expect(docsLink).toHaveAttribute('href', '#docs');

      docsLink.removeAttribute('data-disabled');
      detachedList.appendChild(docsLink);
      controller.sync();
      expect(docsLink).not.toHaveAttribute('aria-disabled');
      expect(docsLink).toHaveAttribute('href', '#docs');
      docsLink.click();
      expect(controller.getValue()).toBe('docs');

      controller.destroy();
      detached.remove();
    });
  });
});
