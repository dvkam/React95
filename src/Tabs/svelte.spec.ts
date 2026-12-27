import {
  TABS_CLASS_NAMES,
  attachSvelteTabs,
  createSvelteTabs,
  svelteTabs
} from './svelte';

function requireEl(parent: ParentNode, selector: string): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`Expected element matching ${selector}`);
  }
  return el;
}

describe('Tabs Svelte adapter', () => {
  describe('createSvelteTabs', () => {
    it('builds headless and styled attributes, keyed row ordering, and roving tabIndex', () => {
      const items = [
        { value: 'controls', label: 'Controls' },
        { value: 'variants', label: 'Variants', disabled: true },
        { value: 'themes', label: 'Themes' },
        { value: 'printer', label: 'Printer', ariaDisabled: 'true' as const }
      ];

      const headless = createSvelteTabs({
        items,
        value: 'controls',
        rows: 2,
        idPrefix: 'demo'
      });

      expect(headless.isMultiRow).toBe(true);
      expect(headless.orderedRows.map(row => row.index)).toEqual([1, 0]);
      expect(headless.listProps.role).toBe('tablist');
      expect(headless.listProps['data-multi-row']).toBe('true');
      expect(headless.listProps.class).toBeUndefined();

      const row0 = headless.orderedRows[1];
      const firstTab = row0?.tabs[0];
      const secondTab = row0?.tabs[1];
      if (!row0 || !firstTab || !secondTab) {
        throw new Error('Expected row 0 with two tabs');
      }

      expect(headless.getRowProps(row0)).toEqual({ 'data-row-index': '0' });

      const firstTabProps = headless.getTabProps(firstTab);
      expect(firstTabProps).toMatchObject({
        role: 'tab',
        id: 'demo-tab-0',
        type: 'button',
        'aria-selected': 'true',
        'aria-controls': 'demo-panel-0',
        'data-tab-value': 'controls',
        tabindex: 0
      });
      expect(firstTabProps.class).toBeUndefined();

      const disabledTabProps = headless.getTabProps(secondTab);
      expect(disabledTabProps).toMatchObject({
        role: 'tab',
        disabled: true,
        'data-disabled': '',
        'aria-selected': 'false',
        tabindex: -1
      });

      expect(headless.getPanelProps(firstTab)).toEqual({
        role: 'tabpanel',
        id: 'demo-panel-0',
        'aria-labelledby': 'demo-tab-0'
      });
      expect(headless.getPanelProps(secondTab)).toEqual({
        role: 'tabpanel',
        id: 'demo-panel-1',
        'aria-labelledby': 'demo-tab-1',
        hidden: true
      });

      const styled = createSvelteTabs({
        items,
        value: 'controls',
        rows: 2,
        styled: true,
        className: 'custom-tabs'
      });
      expect(styled.listProps.class).toBe(
        `${TABS_CLASS_NAMES.list} custom-tabs`
      );
      expect(styled.getRowProps(row0).class).toBe(TABS_CLASS_NAMES.row);
      expect(styled.getTabProps(firstTab).class).toBe(TABS_CLASS_NAMES.tab);
      expect(styled.getPanelProps(firstTab).class).toBe(TABS_CLASS_NAMES.panel);
    });

    it('guards disabled tab mousedown/click and invokes callbacks for enabled tabs', () => {
      const onChange = vi.fn();
      const onClick = vi.fn();
      const onMouseDown = vi.fn();

      const tabs = createSvelteTabs({
        items: [
          { value: 'a' },
          { value: 'b', disabled: true },
          { value: 'c', ariaDisabled: 'true' as const }
        ],
        value: 'a',
        onChange
      });

      const [tabA, tabB, tabC] = tabs.tabs;
      if (!tabA || !tabB || !tabC) {
        throw new Error('Expected three tabs');
      }

      const propsA = tabs.getTabProps(tabA, { onClick, onMouseDown });
      const propsB = tabs.getTabProps(tabB, { onClick, onMouseDown });
      const propsC = tabs.getTabProps(tabC, { onClick, onMouseDown });

      const mouseDownDisabled = new MouseEvent('mousedown', {
        cancelable: true
      });
      propsB.onmousedown(mouseDownDisabled);
      expect(mouseDownDisabled.defaultPrevented).toBe(true);
      expect(onMouseDown).not.toHaveBeenCalled();

      const clickDisabled = new MouseEvent('click', { cancelable: true });
      propsB.onclick(clickDisabled);
      expect(clickDisabled.defaultPrevented).toBe(true);

      const clickAriaDisabled = new MouseEvent('click', { cancelable: true });
      propsC.onclick(clickAriaDisabled);
      expect(clickAriaDisabled.defaultPrevented).toBe(true);
      expect(onClick).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();

      const mouseDownEnabled = new MouseEvent('mousedown', {
        cancelable: true
      });
      propsA.onmousedown(mouseDownEnabled);
      expect(mouseDownEnabled.defaultPrevented).toBe(false);
      expect(onMouseDown).toHaveBeenCalledTimes(1);

      const clickEnabled = new MouseEvent('click', { cancelable: true });
      propsA.onclick(clickEnabled);
      expect(onClick).toHaveBeenCalledWith('a', clickEnabled);
      expect(onChange).toHaveBeenCalledWith('a', clickEnabled);
    });

    it('supports select(), resolveNext(), and keyboard handling through listProps.onkeydown', () => {
      const onChange = vi.fn();
      const onKeyDown = vi.fn();

      const tabs = createSvelteTabs({
        items: [
          { value: 'a' },
          { value: 'b', disabled: true },
          { value: 'c' },
          { value: 'd' }
        ],
        value: 'a',
        rows: 2,
        onChange,
        onKeyDown
      });

      expect(tabs.select('b')).toBe(false);
      expect(tabs.select('a')).toBe(true);
      expect(onChange).not.toHaveBeenCalled();

      expect(tabs.select('c')).toBe(true);
      expect(onChange).toHaveBeenCalledWith('c', undefined);

      expect(tabs.resolveNext('ArrowRight')?.value).toBe('c');
      expect(tabs.resolveNext('ArrowDown')?.value).toBe('c');
      expect(tabs.resolveNext('ArrowRight', { direction: 'rtl' })?.value).toBe(
        'd'
      );

      document.body.innerHTML = `
        <div role="tablist" data-multi-row="true">
          <div data-row-index="0">
            <button role="tab" type="button" data-tab-value="a">A</button>
          </div>
          <div data-row-index="1">
            <button role="tab" type="button" data-tab-value="c">C</button>
          </div>
        </div>
      `;
      const tabA = requireEl(document, '[data-tab-value="a"]');
      const tabC = requireEl(document, '[data-tab-value="c"]');
      const clicked = vi.fn();
      tabC.addEventListener('click', clicked);

      const event = new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        cancelable: true
      });
      Object.defineProperty(event, 'target', { value: tabA });
      tabs.listProps.onkeydown(event);

      expect(onKeyDown).toHaveBeenCalledWith(event);
      expect(event.defaultPrevented).toBe(true);
      expect(clicked).toHaveBeenCalledTimes(1);
    });

    it('preserves focus when clicking a focused tab triggers a multi-row reorder', async () => {
      document.body.innerHTML = `
        <div role="tablist" data-multi-row="true">
          <div data-row-index="1">
            <button role="tab" type="button" id="tab-c" data-tab-value="c">C</button>
          </div>
          <div data-row-index="0">
            <button role="tab" type="button" id="tab-a" data-tab-value="a">A</button>
          </div>
        </div>
      `;

      const list = requireEl(document, '[role="tablist"]');
      const row1 = requireEl(document, '[data-row-index="1"]');
      const tabC = requireEl(document, '#tab-c');

      const tabs = createSvelteTabs({
        items: [{ value: 'a' }, { value: 'b' }, { value: 'c' }, { value: 'd' }],
        value: 'a',
        rows: 2,
        onChange: () => {
          // Simulate Svelte reordering row 1 to the bottom and dropping focus to body.
          list.appendChild(row1);
          tabC.blur();
        }
      });

      const resolvedC = tabs.tabs.find(tab => tab.value === 'c');
      if (!resolvedC) {
        throw new Error('Expected tab c');
      }

      tabC.focus();
      expect(document.activeElement).toBe(tabC);

      const propsC = tabs.getTabProps(resolvedC);
      const clickEvent = new MouseEvent('click', {
        bubbles: true,
        cancelable: true
      });
      Object.defineProperty(clickEvent, 'currentTarget', { value: tabC });
      propsC.onclick(clickEvent);

      await Promise.resolve();
      expect(document.activeElement).toBe(tabC);
    });
  });

  describe('svelteTabs action', () => {
    beforeEach(() => {
      document.body.innerHTML = '';
    });

    it('manages DOM attributes, updates without echoing onChange, and cleans up on destroy', () => {
      document.body.innerHTML = `
        <div id="wrap">
          <div id="list">
            <button type="button" id="t-one" role="tab" data-tab-value="one">One</button>
            <button type="button" id="t-two" role="tab" data-tab-value="two" disabled>Two</button>
            <button type="button" id="t-three" role="tab" data-tab-value="three">Three</button>
            <button type="button" id="t-four" role="tab" data-tab-value="four">Four</button>
          </div>
          <div id="p-one" data-tab-panel="one">Panel 1</div>
          <div id="p-two" data-tab-panel="two">Panel 2</div>
          <div id="p-three" data-tab-panel="three">Panel 3</div>
          <div id="p-four" data-tab-panel="four">Panel 4</div>
        </div>
      `;

      const list = requireEl(document, '#list');
      const onChangeFirst = vi.fn();
      const action = svelteTabs(list, {
        value: 'one',
        rows: 2,
        styled: true,
        onChange: onChangeFirst
      });

      expect(list.classList.contains(TABS_CLASS_NAMES.list)).toBe(true);
      expect(
        Array.from(list.children).map(el => el.getAttribute('data-row-index'))
      ).toEqual(['1', '0']);
      expect(requireEl(document, '#p-one').hidden).toBe(false);
      expect(requireEl(document, '#p-three').hidden).toBe(true);

      // Programmatic update should move row 1 to bottom without firing onChange.
      const onChangeSecond = vi.fn();
      action.update({
        value: 'three',
        rows: 2,
        styled: true,
        onChange: onChangeSecond
      });
      expect(onChangeFirst).not.toHaveBeenCalled();
      expect(onChangeSecond).not.toHaveBeenCalled();
      expect(
        Array.from(list.children).map(el => el.getAttribute('data-row-index'))
      ).toEqual(['0', '1']);
      expect(requireEl(document, '#p-three').hidden).toBe(false);

      // User click uses the updated onChange callback.
      requireEl(document, '#t-one').click();
      expect(onChangeFirst).not.toHaveBeenCalled();
      expect(onChangeSecond).toHaveBeenCalledWith(
        'one',
        requireEl(document, '#t-one'),
        expect.any(MouseEvent)
      );

      // Disabled tab click is ignored.
      onChangeSecond.mockClear();
      requireEl(document, '#t-two').click();
      expect(onChangeSecond).not.toHaveBeenCalled();

      // Destroy removes listeners.
      action.destroy();
      requireEl(document, '#t-three').click();
      expect(onChangeSecond).not.toHaveBeenCalled();
    });

    it('supports Svelte 5 {@attach} attachments via attachSvelteTabs', () => {
      document.body.innerHTML = `
        <div id="attach-wrap">
          <div id="attach-list">
            <button type="button" id="at-one" role="tab" data-tab-value="one">One</button>
            <button type="button" id="at-two" role="tab" data-tab-value="two">Two</button>
          </div>
          <div id="ap-one" data-tab-panel="one">Panel 1</div>
          <div id="ap-two" data-tab-panel="two">Panel 2</div>
        </div>
      `;

      const list = requireEl(document, '#attach-list');
      const onChange = vi.fn();
      const cleanup = attachSvelteTabs({
        value: 'one',
        styled: true,
        onChange
      })(list);

      expect(list.getAttribute('role')).toBe('tablist');
      expect(requireEl(document, '#ap-one').hidden).toBe(false);
      expect(requireEl(document, '#ap-two').hidden).toBe(true);

      requireEl(document, '#at-two').click();
      expect(onChange).toHaveBeenCalledWith(
        'two',
        requireEl(document, '#at-two'),
        expect.any(MouseEvent)
      );
      expect(requireEl(document, '#ap-two').hidden).toBe(false);

      onChange.mockClear();
      cleanup();
      requireEl(document, '#at-one').click();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('removes only generated react95-* classes on mode change and teardown for action and attachment', () => {
      document.body.innerHTML = `
        <div id="style-wrap">
          <div id="style-list" class="author-list">
            <button type="button" id="st-one" class="author-tab" role="tab" data-tab-value="one">One</button>
            <button type="button" id="st-two" class="author-tab react95-tab" role="tab" data-tab-value="two">Two</button>
            <button type="button" id="st-three" class="author-tab" role="tab" data-tab-value="three">Three</button>
            <button type="button" id="st-four" class="author-tab" role="tab" data-tab-value="four">Four</button>
          </div>
          <div id="sp-one" class="author-panel" data-tab-panel="one">Panel 1</div>
          <div id="sp-two" class="author-panel react95-tab-body" data-tab-panel="two">Panel 2</div>
          <div id="sp-three" class="author-panel" data-tab-panel="three">Panel 3</div>
          <div id="sp-four" class="author-panel" data-tab-panel="four">Panel 4</div>
        </div>
      `;

      const list = requireEl(document, '#style-list');
      const tabOne = requireEl(document, '#st-one');
      const tabTwo = requireEl(document, '#st-two');
      const panelOne = requireEl(document, '#sp-one');
      const panelTwo = requireEl(document, '#sp-two');

      // Action path: styled -> unstyled -> destroy.
      const action = svelteTabs(list, {
        value: 'one',
        rows: 2,
        styled: true
      });
      expect(list.classList.contains(TABS_CLASS_NAMES.list)).toBe(true);
      expect(tabOne.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);
      expect(panelOne.classList.contains(TABS_CLASS_NAMES.panel)).toBe(true);
      const rows = Array.from(
        list.querySelectorAll<HTMLElement>('[data-row-index]')
      );
      expect(
        rows.every(row => row.classList.contains(TABS_CLASS_NAMES.row))
      ).toBe(true);

      action.update({ value: 'one', rows: 2, styled: false });
      expect(list.classList.contains(TABS_CLASS_NAMES.list)).toBe(false);
      expect(list.classList.contains('author-list')).toBe(true);
      expect(tabOne.classList.contains(TABS_CLASS_NAMES.tab)).toBe(false);
      expect(tabOne.classList.contains('author-tab')).toBe(true);
      expect(tabTwo.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);
      expect(panelOne.classList.contains(TABS_CLASS_NAMES.panel)).toBe(false);
      expect(panelOne.classList.contains('author-panel')).toBe(true);
      expect(panelTwo.classList.contains(TABS_CLASS_NAMES.panel)).toBe(true);
      expect(
        rows.every(row => !row.classList.contains(TABS_CLASS_NAMES.row))
      ).toBe(true);
      action.destroy();

      // Attachment path: styled -> cleanup -> unstyled recreation.
      const cleanupStyled = attachSvelteTabs({
        value: 'one',
        rows: 2,
        styled: true
      })(list);
      expect(list.classList.contains(TABS_CLASS_NAMES.list)).toBe(true);
      expect(tabOne.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);
      expect(panelOne.classList.contains(TABS_CLASS_NAMES.panel)).toBe(true);

      cleanupStyled();
      const cleanupUnstyled = attachSvelteTabs({
        value: 'one',
        rows: 2,
        styled: false
      })(list);

      expect(list.classList.contains(TABS_CLASS_NAMES.list)).toBe(false);
      expect(list.classList.contains('author-list')).toBe(true);
      expect(tabOne.classList.contains(TABS_CLASS_NAMES.tab)).toBe(false);
      expect(tabOne.classList.contains('author-tab')).toBe(true);
      expect(tabTwo.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);
      expect(panelOne.classList.contains(TABS_CLASS_NAMES.panel)).toBe(false);
      expect(panelOne.classList.contains('author-panel')).toBe(true);
      expect(panelTwo.classList.contains(TABS_CLASS_NAMES.panel)).toBe(true);
      expect(
        Array.from(
          list.querySelectorAll<HTMLElement>('[data-row-index]')
        ).every(row => !row.classList.contains(TABS_CLASS_NAMES.row))
      ).toBe(true);
      cleanupUnstyled();
    });

    it('syncs appended and newly enabled tabs before applying controlled value without echoing onChange', () => {
      document.body.innerHTML = `
        <div id="dynamic-wrap">
          <div id="dynamic-list">
            <button type="button" id="dt-one" role="tab" data-tab-value="one">One</button>
            <button type="button" id="dt-two" role="tab" data-tab-value="two" disabled>Two</button>
          </div>
          <div id="dp-one" data-tab-panel="one">Panel 1</div>
          <div id="dp-two" data-tab-panel="two">Panel 2</div>
        </div>
      `;

      const wrap = requireEl(document, '#dynamic-wrap');
      const list = requireEl(document, '#dynamic-list');
      const tabTwo = requireEl(document, '#dt-two') as HTMLButtonElement;
      const onChange = vi.fn();

      const action = svelteTabs(list, {
        value: 'one',
        styled: true,
        onChange
      });

      // Append a new tab and panel, then select it in the same update.
      const tabThree = document.createElement('button');
      tabThree.type = 'button';
      tabThree.id = 'dt-three';
      tabThree.setAttribute('role', 'tab');
      tabThree.dataset.tabValue = 'three';
      tabThree.textContent = 'Three';
      list.appendChild(tabThree);

      const panelThree = document.createElement('div');
      panelThree.id = 'dp-three';
      panelThree.dataset.tabPanel = 'three';
      panelThree.textContent = 'Panel 3';
      wrap.appendChild(panelThree);

      action.update({ value: 'three', styled: true, onChange });
      expect(onChange).not.toHaveBeenCalled();
      expect(tabThree.getAttribute('aria-selected')).toBe('true');
      expect(tabThree.tabIndex).toBe(0);
      expect(tabThree.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);
      expect(panelThree.hidden).toBe(false);
      expect(requireEl(document, '#dp-one').hidden).toBe(true);

      // Enable a previously disabled tab and select it in the same update.
      tabTwo.disabled = false;
      action.update({ value: 'two', styled: true, onChange });
      expect(onChange).not.toHaveBeenCalled();
      expect(tabTwo.getAttribute('aria-selected')).toBe('true');
      expect(tabTwo.tabIndex).toBe(0);
      expect(tabTwo.hasAttribute('data-disabled')).toBe(false);
      expect(requireEl(document, '#dp-two').hidden).toBe(false);
      expect(panelThree.hidden).toBe(true);

      // Destroy cleans up generated classes on dynamically appended elements too.
      action.destroy();
      expect(tabThree.classList.contains(TABS_CLASS_NAMES.tab)).toBe(false);
      expect(panelThree.classList.contains(TABS_CLASS_NAMES.panel)).toBe(false);
    });

    it('preserves author-provided class-only .react95-tab-row containers on action and attachment cleanup', () => {
      document.body.innerHTML = `
        <div id="row-wrap">
          <div id="row-list" class="author-list">
            <div id="author-row-0" class="react95-tab-row author-row">
              <button type="button" id="rt-one" role="tab" data-tab-value="one">One</button>
              <button type="button" id="rt-two" role="tab" data-tab-value="two">Two</button>
            </div>
            <div id="author-row-1" class="react95-tab-row author-row">
              <button type="button" id="rt-three" role="tab" data-tab-value="three">Three</button>
              <button type="button" id="rt-four" role="tab" data-tab-value="four">Four</button>
            </div>
          </div>
          <div id="rp-one" data-tab-panel="one">Panel 1</div>
          <div id="rp-two" data-tab-panel="two">Panel 2</div>
          <div id="rp-three" data-tab-panel="three">Panel 3</div>
          <div id="rp-four" data-tab-panel="four">Panel 4</div>
        </div>
      `;

      const list = requireEl(document, '#row-list');
      const row0 = requireEl(document, '#author-row-0');
      const row1 = requireEl(document, '#author-row-1');

      // Action path: styled -> unstyled -> destroy keeps author row classes.
      const action = svelteTabs(list, { value: 'one', rows: 2, styled: true });
      expect(row0.getAttribute('data-row-index')).toBe('0');
      expect(row1.getAttribute('data-row-index')).toBe('1');
      expect(row0.classList.contains(TABS_CLASS_NAMES.row)).toBe(true);
      expect(row1.classList.contains(TABS_CLASS_NAMES.row)).toBe(true);

      action.update({ value: 'one', rows: 2, styled: false });
      expect(row0.classList.contains(TABS_CLASS_NAMES.row)).toBe(true);
      expect(row0.classList.contains('author-row')).toBe(true);
      expect(row1.classList.contains(TABS_CLASS_NAMES.row)).toBe(true);
      expect(row1.classList.contains('author-row')).toBe(true);
      expect(list.classList.contains(TABS_CLASS_NAMES.list)).toBe(false);
      action.destroy();
      expect(row0.classList.contains(TABS_CLASS_NAMES.row)).toBe(true);
      expect(row1.classList.contains(TABS_CLASS_NAMES.row)).toBe(true);

      // Reset to fresh DOM to test class-only rows on the attachment path too.
      list.appendChild(row0);
      list.appendChild(row1);
      row0.removeAttribute('data-row-index');
      row1.removeAttribute('data-row-index');

      const cleanupStyled = attachSvelteTabs({
        value: 'one',
        rows: 2,
        styled: true
      })(list);
      expect(row0.getAttribute('data-row-index')).toBe('0');
      expect(row1.getAttribute('data-row-index')).toBe('1');

      cleanupStyled();
      expect(row0.classList.contains(TABS_CLASS_NAMES.row)).toBe(true);
      expect(row0.classList.contains('author-row')).toBe(true);
      expect(row1.classList.contains(TABS_CLASS_NAMES.row)).toBe(true);
      expect(row1.classList.contains('author-row')).toBe(true);
      expect(list.classList.contains(TABS_CLASS_NAMES.list)).toBe(false);
    });
  });
});
