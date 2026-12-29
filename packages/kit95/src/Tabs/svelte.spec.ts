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
        styled: false,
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

      const canceled = tabs.getTabProps(tabA, {
        onClick: (_value, event) => event.preventDefault()
      });
      canceled.onclick(new MouseEvent('click', { cancelable: true }));
      expect(onChange).not.toHaveBeenCalled();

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

    it('removes only generated kit95-* classes on mode change and teardown for action and attachment', () => {
      document.body.innerHTML = `
        <div id="style-wrap">
          <div id="style-list" class="author-list">
            <button type="button" id="st-one" class="author-tab" role="tab" data-tab-value="one">One</button>
            <button type="button" id="st-two" class="author-tab kit95-tab" role="tab" data-tab-value="two">Two</button>
            <button type="button" id="st-three" class="author-tab" role="tab" data-tab-value="three">Three</button>
            <button type="button" id="st-four" class="author-tab" role="tab" data-tab-value="four">Four</button>
          </div>
          <div id="sp-one" class="author-panel" data-tab-panel="one">Panel 1</div>
          <div id="sp-two" class="author-panel kit95-tab-body" data-tab-panel="two">Panel 2</div>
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
        rows: 2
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
        rows: 2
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
      tabThree.dataset['tabValue'] = 'three';
      tabThree.textContent = 'Three';
      list.appendChild(tabThree);

      const panelThree = document.createElement('div');
      panelThree.id = 'dp-three';
      panelThree.dataset['tabPanel'] = 'three';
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

    it('preserves author-provided class-only .kit95-tab-row containers on action and attachment cleanup', () => {
      document.body.innerHTML = `
        <div id="row-wrap">
          <div id="row-list" class="author-list">
            <div id="author-row-0" class="kit95-tab-row author-row">
              <button type="button" id="rt-one" role="tab" data-tab-value="one">One</button>
              <button type="button" id="rt-two" role="tab" data-tab-value="two">Two</button>
            </div>
            <div id="author-row-1" class="kit95-tab-row author-row">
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

    it('appends and selects a new tab in a single update when rows: 2 generates rows for both svelteTabs and attachSvelteTabs', () => {
      const setupFixture = (prefix: string) => {
        document.body.innerHTML = `
          <div id="${prefix}-wrap">
            <div id="${prefix}-list">
              <button type="button" id="${prefix}-a" role="tab" data-tab-value="a">A</button>
              <button type="button" id="${prefix}-b" role="tab" data-tab-value="b">B</button>
              <button type="button" id="${prefix}-c" role="tab" data-tab-value="c">C</button>
              <button type="button" id="${prefix}-d" role="tab" data-tab-value="d">D</button>
            </div>
            <div id="${prefix}-pa" data-tab-panel="a">Panel A</div>
            <div id="${prefix}-pb" data-tab-panel="b">Panel B</div>
            <div id="${prefix}-pc" data-tab-panel="c">Panel C</div>
            <div id="${prefix}-pd" data-tab-panel="d">Panel D</div>
          </div>
        `;
        const wrap = requireEl(document, `#${prefix}-wrap`);
        const list = requireEl(document, `#${prefix}-list`);
        const appendE = () => {
          const tabE = document.createElement('button');
          tabE.type = 'button';
          tabE.id = `${prefix}-e`;
          tabE.setAttribute('role', 'tab');
          tabE.dataset['tabValue'] = 'e';
          tabE.textContent = 'E';
          list.appendChild(tabE);

          const panelE = document.createElement('div');
          panelE.id = `${prefix}-pe`;
          panelE.dataset['tabPanel'] = 'e';
          panelE.textContent = 'Panel E';
          wrap.appendChild(panelE);
          return { tabE, panelE };
        };
        return { list, appendE };
      };

      // 1. svelteTabs action path.
      const actionFixture = setupFixture('act');
      const actionOnChange = vi.fn();
      const action = svelteTabs(actionFixture.list, {
        value: 'a',
        rows: 2,
        styled: true,
        onChange: actionOnChange
      });

      const { tabE: actTabE, panelE: actPanelE } = actionFixture.appendE();
      action.update({
        value: 'e',
        rows: 2,
        styled: true,
        onChange: actionOnChange
      });

      const actTabA = requireEl(document, '#act-a');
      const actPanelA = requireEl(document, '#act-pa');
      expect(actionOnChange).not.toHaveBeenCalled();
      expect(actTabE.getAttribute('aria-selected')).toBe('true');
      expect(actTabE.tabIndex).toBe(0);
      expect(actTabA.getAttribute('aria-selected')).toBe('false');
      expect(actTabA.tabIndex).toBe(-1);
      expect(actPanelE.hidden).toBe(false);
      expect(actPanelA.hidden).toBe(true);
      expect(actTabE.parentElement?.hasAttribute('data-row-index')).toBe(true);
      expect(actionFixture.list.lastElementChild?.contains(actTabE)).toBe(true);

      action.destroy();
      expect(actTabE.classList.contains(TABS_CLASS_NAMES.tab)).toBe(false);
      expect(actPanelE.classList.contains(TABS_CLASS_NAMES.panel)).toBe(false);

      // 2. attachSvelteTabs attachment path.
      const attachFixture = setupFixture('att');
      const attachOnChange = vi.fn();
      const cleanupFirst = attachSvelteTabs({
        value: 'a',
        rows: 2,
        styled: true,
        onChange: attachOnChange
      })(attachFixture.list);

      cleanupFirst();
      const { tabE: attTabE, panelE: attPanelE } = attachFixture.appendE();
      const cleanupSecond = attachSvelteTabs({
        value: 'e',
        rows: 2,
        styled: true,
        onChange: attachOnChange
      })(attachFixture.list);

      const attTabA = requireEl(document, '#att-a');
      const attPanelA = requireEl(document, '#att-pa');
      expect(attachOnChange).not.toHaveBeenCalled();
      expect(attTabE.getAttribute('aria-selected')).toBe('true');
      expect(attTabE.tabIndex).toBe(0);
      expect(attTabA.getAttribute('aria-selected')).toBe('false');
      expect(attTabA.tabIndex).toBe(-1);
      expect(attPanelE.hidden).toBe(false);
      expect(attPanelA.hidden).toBe(true);
      expect(attTabE.parentElement?.hasAttribute('data-row-index')).toBe(true);
      expect(attachFixture.list.lastElementChild?.contains(attTabE)).toBe(true);

      cleanupSecond();
      expect(attTabE.classList.contains(TABS_CLASS_NAMES.tab)).toBe(false);
      expect(attPanelE.classList.contains(TABS_CLASS_NAMES.panel)).toBe(false);
    });

    it('tracks and cleans up classes added during click-driven sync on appended tabs without removing author classes', () => {
      const setupFixture = (prefix: string) => {
        document.body.innerHTML = `
          <div id="${prefix}-wrap">
            <div id="${prefix}-list" class="author-list">
              <button type="button" id="${prefix}-a" class="author-tab" role="tab" data-tab-value="a">A</button>
              <button type="button" id="${prefix}-b" class="author-tab kit95-tab" role="tab" data-tab-value="b">B</button>
              <button type="button" id="${prefix}-c" class="author-tab" role="tab" data-tab-value="c"><svg viewBox="0 0 10 10"><path id="${prefix}-c-icon" d="M0 0h10v10H0z" /></svg>C</button>
              <button type="button" id="${prefix}-d" class="author-tab" role="tab" data-tab-value="d">D</button>
            </div>
            <div id="${prefix}-pa" class="author-panel" data-tab-panel="a">Panel A</div>
            <div id="${prefix}-pb" class="author-panel kit95-tab-body" data-tab-panel="b">Panel B</div>
            <div id="${prefix}-pc" class="author-panel" data-tab-panel="c">Panel C</div>
            <div id="${prefix}-pd" class="author-panel" data-tab-panel="d">Panel D</div>
          </div>
        `;
        const wrap = requireEl(document, `#${prefix}-wrap`);
        const list = requireEl(document, `#${prefix}-list`);
        const appendTabs = () => {
          const tabE = document.createElement('button');
          tabE.type = 'button';
          tabE.id = `${prefix}-e`;
          tabE.className = 'author-tab';
          tabE.setAttribute('role', 'tab');
          tabE.dataset['tabValue'] = 'e';
          tabE.textContent = 'E';
          list.appendChild(tabE);

          const panelE = document.createElement('div');
          panelE.id = `${prefix}-pe`;
          panelE.className = 'author-panel';
          panelE.dataset['tabPanel'] = 'e';
          panelE.textContent = 'Panel E';
          wrap.appendChild(panelE);

          const tabF = document.createElement('button');
          tabF.type = 'button';
          tabF.id = `${prefix}-f`;
          tabF.className = 'author-tab kit95-tab';
          tabF.setAttribute('role', 'tab');
          tabF.dataset['tabValue'] = 'f';
          tabF.textContent = 'F';
          list.appendChild(tabF);

          const panelF = document.createElement('div');
          panelF.id = `${prefix}-pf`;
          panelF.className = 'author-panel kit95-tab-body';
          panelF.dataset['tabPanel'] = 'f';
          panelF.textContent = 'Panel F';
          wrap.appendChild(panelF);

          return { tabE, panelE, tabF, panelF };
        };
        return { list, appendTabs };
      };

      // 1. svelteTabs action path.
      const act = setupFixture('clk-act');
      const action = svelteTabs(act.list, {
        value: 'a',
        rows: 2,
        styled: true
      });
      const actAppended = act.appendTabs();
      const actPath = document.querySelector('#clk-act-c-icon');
      if (!actPath) {
        throw new Error('Expected SVG path inside tab C');
      }
      actPath.dispatchEvent(new MouseEvent('click', { bubbles: true }));

      expect(actAppended.tabE.classList.contains(TABS_CLASS_NAMES.tab)).toBe(
        true
      );
      expect(
        actAppended.panelE.classList.contains(TABS_CLASS_NAMES.panel)
      ).toBe(true);

      action.update({ value: 'c', rows: 2, styled: false });
      expect(act.list.classList.contains(TABS_CLASS_NAMES.list)).toBe(false);
      expect(act.list.classList.contains('author-list')).toBe(true);
      expect(actAppended.tabE.classList.contains(TABS_CLASS_NAMES.tab)).toBe(
        false
      );
      expect(actAppended.tabE.classList.contains('author-tab')).toBe(true);
      expect(
        actAppended.panelE.classList.contains(TABS_CLASS_NAMES.panel)
      ).toBe(false);
      expect(actAppended.panelE.classList.contains('author-panel')).toBe(true);
      expect(
        requireEl(document, '#clk-act-b').classList.contains(
          TABS_CLASS_NAMES.tab
        )
      ).toBe(true);
      expect(
        requireEl(document, '#clk-act-pb').classList.contains(
          TABS_CLASS_NAMES.panel
        )
      ).toBe(true);
      expect(actAppended.tabF.classList.contains(TABS_CLASS_NAMES.tab)).toBe(
        true
      );
      expect(
        actAppended.panelF.classList.contains(TABS_CLASS_NAMES.panel)
      ).toBe(true);
      action.destroy();

      // 2. attachSvelteTabs attachment path.
      const att = setupFixture('clk-att');
      const cleanupStyled = attachSvelteTabs({
        value: 'a',
        rows: 2,
        styled: true
      })(att.list);
      const attAppended = att.appendTabs();
      const attPath = document.querySelector('#clk-att-c-icon');
      if (!attPath) {
        throw new Error('Expected SVG path inside tab C');
      }
      attPath.dispatchEvent(new MouseEvent('click', { bubbles: true }));

      expect(attAppended.tabE.classList.contains(TABS_CLASS_NAMES.tab)).toBe(
        true
      );
      expect(
        attAppended.panelE.classList.contains(TABS_CLASS_NAMES.panel)
      ).toBe(true);

      cleanupStyled();
      const cleanupUnstyled = attachSvelteTabs({
        value: 'c',
        rows: 2,
        styled: false
      })(att.list);

      expect(att.list.classList.contains(TABS_CLASS_NAMES.list)).toBe(false);
      expect(att.list.classList.contains('author-list')).toBe(true);
      expect(attAppended.tabE.classList.contains(TABS_CLASS_NAMES.tab)).toBe(
        false
      );
      expect(attAppended.tabE.classList.contains('author-tab')).toBe(true);
      expect(
        attAppended.panelE.classList.contains(TABS_CLASS_NAMES.panel)
      ).toBe(false);
      expect(attAppended.panelE.classList.contains('author-panel')).toBe(true);
      expect(
        requireEl(document, '#clk-att-b').classList.contains(
          TABS_CLASS_NAMES.tab
        )
      ).toBe(true);
      expect(
        requireEl(document, '#clk-att-pb').classList.contains(
          TABS_CLASS_NAMES.panel
        )
      ).toBe(true);
      expect(attAppended.tabF.classList.contains(TABS_CLASS_NAMES.tab)).toBe(
        true
      );
      expect(
        attAppended.panelF.classList.contains(TABS_CLASS_NAMES.panel)
      ).toBe(true);
      cleanupUnstyled();
    });

    it('preserves author data-disabled and classes added by target or nested click listeners across update and destroy', () => {
      document.body.innerHTML = `
        <div id="author-click-wrap">
          <div id="outer-list">
            <button type="button" id="outer-a" role="tab" data-tab-value="a">A</button>
            <button type="button" id="outer-b" role="tab" data-tab-value="b">B</button>
          </div>
          <div id="outer-pa" data-tab-panel="a">Panel A</div>
          <div id="outer-pb" data-tab-panel="b">
            <div id="inner-list" role="tablist">
              <button type="button" id="inner-1" role="tab" data-tab-value="i1">Inner 1</button>
              <button type="button" id="inner-2" role="tab" data-tab-value="i2">Inner 2</button>
            </div>
          </div>
        </div>
      `;

      const outerList = requireEl(document, '#outer-list');
      const outerA = requireEl(document, '#outer-a');
      const outerB = requireEl(document, '#outer-b');
      const innerList = requireEl(document, '#inner-list');
      const inner2 = requireEl(document, '#inner-2');

      const action = svelteTabs(outerList, { value: 'a', styled: false });
      const innerCleanup = attachSvelteTabs({ value: 'i1', styled: false })(
        innerList
      );

      outerB.addEventListener('click', () => {
        outerA.setAttribute('data-disabled', 'true');
        outerA.classList.add(TABS_CLASS_NAMES.tab);
      });
      inner2.addEventListener('click', () => {
        outerB.classList.add(TABS_CLASS_NAMES.tab);
      });

      outerB.click();
      expect(outerA.getAttribute('data-disabled')).toBe('true');
      expect(outerA.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);

      inner2.click();
      expect(outerB.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);

      // Subsequent update and destroy must preserve author data-disabled and classes.
      action.update({ value: 'b', styled: false });
      expect(outerA.getAttribute('data-disabled')).toBe('true');
      expect(outerA.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);
      expect(outerB.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);

      action.destroy();
      innerCleanup();
      expect(outerA.getAttribute('data-disabled')).toBe('true');
      expect(outerA.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);
      expect(outerB.classList.contains(TABS_CLASS_NAMES.tab)).toBe(true);
    });
  });
});
