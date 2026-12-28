import { computed, signal } from '@angular/core';

import { TABS_CLASS_NAMES, createAngularTabs } from './angular';

type DemoTabValue = 'display' | 'mouse' | 'sound' | 'printer';

type DemoTabItem = {
  readonly value: DemoTabValue;
  readonly label: string;
  readonly disabled?: boolean;
  readonly ariaDisabled?: boolean | 'true' | 'false';
  readonly hidden?: boolean;
  readonly id?: string;
  readonly panelId?: string;
};

const DEMO_ITEMS: readonly DemoTabItem[] = [
  { value: 'display', label: 'Display', id: 'tab-display', panelId: 'panel' },
  { value: 'mouse', label: 'Mouse', id: 'tab-mouse', panelId: 'panel' },
  { value: 'sound', label: 'Sound', id: 'tab-sound', panelId: 'panel' },
  {
    value: 'printer',
    label: 'Printer',
    id: 'tab-printer',
    panelId: 'panel',
    disabled: true
  }
];

describe('Tabs Angular adapter', () => {
  it('preserves multi-row ordering and roving tabIndex with styled: false', () => {
    const tabs = createAngularTabs({
      styled: false,
      items: DEMO_ITEMS,
      defaultValue: 'display',
      rows: 2
    });

    expect(tabs.value()).toBe('display');
    expect(tabs.isMultiRow()).toBe(true);
    expect(tabs.logicalRows().map(row => row.index)).toEqual([0, 1]);
    expect(tabs.orderedRows().map(row => row.index)).toEqual([1, 0]);
    expect(tabs.selectedTab()?.value).toBe('display');
    expect(tabs.focusableTab()?.value).toBe('display');

    expect(tabs.listAttrs()).toEqual({
      role: 'tablist',
      'data-multi-row': 'true'
    });

    const bottomRow = tabs.orderedRows()[1];
    const displayTab = bottomRow?.tabs[0];
    const mouseTab = bottomRow?.tabs[1];
    if (!bottomRow || !displayTab || !mouseTab) {
      throw new Error('Expected bottom row with Display and Mouse tabs');
    }

    expect(tabs.getRowAttributes(bottomRow)).toEqual({
      'data-row-index': '0'
    });
    expect(tabs.getTabAttributes(displayTab)).toEqual({
      role: 'tab',
      id: 'tab-display',
      type: 'button',
      'aria-selected': 'true',
      'aria-controls': 'panel',
      tabindex: 0
    });
    expect(tabs.getTabAttributes(mouseTab)).toEqual({
      role: 'tab',
      id: 'tab-mouse',
      type: 'button',
      'aria-selected': 'false',
      'aria-controls': 'panel',
      tabindex: -1
    });
    expect(tabs.getActivePanelAttributes()).toEqual({
      role: 'tabpanel',
      id: 'panel',
      'aria-labelledby': 'tab-display'
    });
  });

  it('uses Kit95 classes by default', () => {
    const tabs = createAngularTabs({ items: DEMO_ITEMS });
    expect(tabs.listAttrs().class).toBe(TABS_CLASS_NAMES.list);
  });

  it('updates Kit95 classes when the styled signal changes', () => {
    const styled = signal(true);
    const tabs = createAngularTabs({
      items: DEMO_ITEMS,
      defaultValue: 'sound',
      rows: 2,
      styled
    });

    expect(tabs.listAttrs().class).toBe(TABS_CLASS_NAMES.list);
    expect(tabs.getListAttributes({ className: 'extra' }).class).toBe(
      `${TABS_CLASS_NAMES.list} extra`
    );

    const row = tabs.orderedRows()[0];
    const tab = tabs.selectedTab();
    if (!row || !tab) {
      throw new Error('Expected row and selected tab');
    }

    expect(tabs.getRowAttributes(row).class).toBe(TABS_CLASS_NAMES.row);
    expect(tabs.getTabAttributes(tab).class).toBe(TABS_CLASS_NAMES.tab);
    expect(tabs.getPanelAttributes(tab).class).toBe(TABS_CLASS_NAMES.panel);
    expect(tabs.getActivePanelAttributes()).toEqual({
      role: 'tabpanel',
      id: 'panel',
      'aria-labelledby': 'tab-sound',
      class: TABS_CLASS_NAMES.panel
    });

    styled.set(false);
    expect(tabs.listAttrs().class).toBeUndefined();
    expect(tabs.getTabAttributes(tab).class).toBeUndefined();
    expect(tabs.getTabAttributes(tab, { styled: true }).class).toBe(
      TABS_CLASS_NAMES.tab
    );
  });

  it('supports reactive signal inputs for items, rows, orientation, and idPrefix', () => {
    const items = signal<readonly DemoTabItem[]>([
      { value: 'display', label: 'Display' },
      { value: 'mouse', label: 'Mouse' }
    ]);
    const rows = signal(1);
    const orientation = signal<'horizontal' | 'vertical'>('horizontal');
    const idPrefix = signal('prefs');

    const tabs = createAngularTabs({
      items,
      defaultValue: 'display',
      rows,
      orientation,
      idPrefix
    });

    expect(tabs.isMultiRow()).toBe(false);
    expect(tabs.listAttrs()).toEqual({
      role: 'tablist',
      class: TABS_CLASS_NAMES.list
    });
    expect(tabs.tabs()[0]?.id).toBe('prefs-tab-0');
    expect(tabs.tabs()[0]?.panelId).toBe('prefs-panel-0');

    orientation.set('vertical');
    rows.set(2);
    items.set([
      { value: 'display', label: 'Display' },
      { value: 'mouse', label: 'Mouse' },
      { value: 'sound', label: 'Sound' }
    ]);

    expect(tabs.isMultiRow()).toBe(true);
    expect(tabs.listAttrs()).toEqual({
      role: 'tablist',
      class: TABS_CLASS_NAMES.list,
      'aria-orientation': 'vertical',
      'data-multi-row': 'true'
    });
    expect(tabs.logicalRows().length).toBe(2);
  });

  it('keeps shared panelId in sync across tabs and active panel and hides panel when selection disappears', () => {
    const items = signal<readonly DemoTabItem[]>([
      { value: 'display', label: 'Display' },
      { value: 'mouse', label: 'Mouse' },
      { value: 'sound', label: 'Sound' }
    ]);

    const tabs = createAngularTabs({
      items,
      defaultValue: 'display',
      idPrefix: 'prefs',
      panelId: 'settings-panel'
    });

    for (const tab of tabs.tabs()) {
      expect(tabs.getTabAttributes(tab)['aria-controls']).toBe(
        'settings-panel'
      );
    }
    expect(tabs.getActivePanelAttributes()).toEqual({
      role: 'tabpanel',
      class: TABS_CLASS_NAMES.panel,
      id: 'settings-panel',
      'aria-labelledby': 'prefs-tab-0'
    });

    expect(tabs.select('sound')).toBe(true);
    for (const tab of tabs.tabs()) {
      expect(tabs.getTabAttributes(tab)['aria-controls']).toBe(
        'settings-panel'
      );
    }
    expect(tabs.getActivePanelAttributes()).toEqual({
      role: 'tabpanel',
      class: TABS_CLASS_NAMES.panel,
      id: 'settings-panel',
      'aria-labelledby': 'prefs-tab-2'
    });

    // Removing the active tab hides the shared panel instead of leaving a visible unlabelled panel.
    items.set([
      { value: 'display', label: 'Display' },
      { value: 'mouse', label: 'Mouse' }
    ]);

    expect(tabs.selectedTab()).toBeUndefined();
    expect(tabs.getActivePanelAttributes()).toEqual({
      role: 'tabpanel',
      class: TABS_CLASS_NAMES.panel,
      id: 'settings-panel',
      hidden: true
    });
  });

  it('preserves class-backed item identity, getters, and methods when panelId is shared', () => {
    class SettingsTabItem {
      readonly #value: DemoTabValue;
      readonly #label: string;

      constructor(value: DemoTabValue, label: string) {
        this.#value = value;
        this.#label = label;
      }

      get value(): DemoTabValue {
        return this.#value;
      }

      describe(): string {
        return `${this.#value}:${this.#label}`;
      }
    }

    const displayItem = new SettingsTabItem('display', 'Display');
    const soundItem = new SettingsTabItem('sound', 'Sound');

    const tabs = createAngularTabs({
      items: [displayItem, soundItem],
      defaultValue: 'display',
      idPrefix: 'prefs',
      panelId: 'settings-panel'
    });

    const firstTab = tabs.tabs()[0];
    if (!firstTab) {
      throw new Error('Expected first resolved tab');
    }
    expect(tabs.selectedTab()?.item).toBe(displayItem);
    expect(tabs.selectedTab()?.item).toBeInstanceOf(SettingsTabItem);
    expect(tabs.selectedTab()?.item.describe()).toBe('display:Display');
    expect(tabs.getTabAttributes(firstTab)['aria-controls']).toBe(
      'settings-panel'
    );
    expect(tabs.getActivePanelAttributes()).toEqual({
      role: 'tabpanel',
      class: TABS_CLASS_NAMES.panel,
      id: 'settings-panel',
      'aria-labelledby': 'prefs-tab-0'
    });

    expect(tabs.select('sound')).toBe(true);
    expect(tabs.selectedTab()?.item).toBe(soundItem);
    expect(tabs.selectedTab()?.item.describe()).toBe('sound:Sound');
    expect(tabs.orderedRows()[0]?.tabs[1]?.item).toBe(soundItem);
    expect(tabs.getActivePanelAttributes()).toEqual({
      role: 'tabpanel',
      class: TABS_CLASS_NAMES.panel,
      id: 'settings-panel',
      'aria-labelledby': 'prefs-tab-1'
    });
  });

  it('guards disabled and hidden tabs and supports controlled WritableSignal and read-only Signal', () => {
    const onChange = vi.fn();
    const controlled = signal<DemoTabValue | undefined>('display');
    const tabs = createAngularTabs({
      items: DEMO_ITEMS,
      value: controlled,
      rows: 2,
      onChange
    });

    const printer = tabs.tabs().find(tab => tab.value === 'printer');
    const sound = tabs.tabs().find(tab => tab.value === 'sound');
    if (!printer || !sound) {
      throw new Error('Expected printer and sound tabs');
    }

    const disabledMouseDown = new MouseEvent('mousedown', { cancelable: true });
    tabs.onTabMouseDown(printer, disabledMouseDown);
    expect(disabledMouseDown.defaultPrevented).toBe(true);

    const disabledClick = new MouseEvent('click', { cancelable: true });
    tabs.onTabClick(printer, disabledClick);
    expect(disabledClick.defaultPrevented).toBe(true);
    expect(controlled()).toBe('display');
    expect(onChange).not.toHaveBeenCalled();
    expect(tabs.select('printer')).toBe(false);

    const canceled = new MouseEvent('click', { cancelable: true });
    canceled.preventDefault();
    tabs.onTabClick(sound, canceled);
    expect(controlled()).toBe('display');
    expect(onChange).not.toHaveBeenCalled();

    const enabledClick = new MouseEvent('click', { cancelable: true });
    tabs.onTabClick(sound, enabledClick);
    expect(controlled()).toBe('sound');
    expect(onChange).toHaveBeenCalledWith('sound', enabledClick);
    expect(tabs.orderedRows().map(row => row.index)).toEqual([0, 1]);

    // Read-only Signal input does not throw and still notifies onChange.
    const backing = signal<DemoTabValue>('display');
    const readOnlyValue = computed<DemoTabValue | undefined>(() => backing());
    const onReadOnlyChange = vi.fn((next: DemoTabValue) => backing.set(next));
    const readOnlyTabs = createAngularTabs({
      items: DEMO_ITEMS,
      value: readOnlyValue,
      onChange: onReadOnlyChange
    });

    expect(readOnlyTabs.select('mouse')).toBe(true);
    expect(onReadOnlyChange).toHaveBeenCalledWith('mouse', undefined);
    expect(readOnlyTabs.value()).toBe('mouse');
  });

  it('delegates keyboard navigation and preserves focus across keyed row reordering', async () => {
    const tabs = createAngularTabs({
      items: DEMO_ITEMS,
      defaultValue: 'display',
      rows: 2,
      styled: true
    });

    const list = document.createElement('div');
    const rowElements = new Map<number, HTMLDivElement>();
    const tabElements = new Map<DemoTabValue, HTMLButtonElement>();

    const renderKeyedDom = () => {
      const listAttrs = tabs.listAttrs();
      list.setAttribute('role', listAttrs.role);
      if (listAttrs.class) {
        list.className = listAttrs.class;
      }
      if (listAttrs['data-multi-row']) {
        list.setAttribute('data-multi-row', listAttrs['data-multi-row']);
      }

      for (const row of tabs.orderedRows()) {
        let rowEl = rowElements.get(row.index);
        if (!rowEl) {
          rowEl = document.createElement('div');
          rowElements.set(row.index, rowEl);
        }
        const rowAttrs = tabs.getRowAttributes(row);
        rowEl.setAttribute('data-row-index', rowAttrs['data-row-index']);
        if (rowAttrs.class) {
          rowEl.className = rowAttrs.class;
        }
        for (const tab of row.tabs) {
          let btn = tabElements.get(tab.value);
          if (!btn) {
            btn = document.createElement('button');
            btn.textContent = tab.item.label;
            btn.addEventListener('click', event => {
              const latest = tabs
                .tabs()
                .find(entry => entry.value === tab.value);
              if (latest) {
                tabs.onTabClick(latest, event);
                renderKeyedDom();
              }
            });
            tabElements.set(tab.value, btn);
          }
          const attrs = tabs.getTabAttributes(tab);
          btn.setAttribute('type', attrs.type ?? 'button');
          btn.setAttribute('role', attrs.role);
          if (attrs.id) {
            btn.id = attrs.id;
          }
          if (attrs.class) {
            btn.className = attrs.class;
          }
          btn.setAttribute('aria-selected', attrs['aria-selected']);
          btn.setAttribute('tabindex', String(attrs.tabindex));
          btn.disabled = Boolean(attrs.disabled);
          rowEl.appendChild(btn);
        }
        // Keyed reorder moves existing row element in place.
        list.appendChild(rowEl);
      }
    };

    list.addEventListener('keydown', event => {
      tabs.onKeyDown(event);
    });

    document.body.appendChild(list);
    try {
      renderKeyedDom();
      const displayBtn = tabElements.get('display');
      const soundBtn = tabElements.get('sound');
      if (!displayBtn || !soundBtn) {
        throw new Error('Expected rendered Display and Sound tab buttons');
      }

      displayBtn.focus();
      expect(document.activeElement).toBe(displayBtn);

      displayBtn.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      await Promise.resolve();

      expect(tabs.value()).toBe('sound');
      expect(tabs.orderedRows().map(row => row.index)).toEqual([0, 1]);
      expect(document.activeElement).toBe(soundBtn);
      expect(soundBtn.getAttribute('aria-selected')).toBe('true');
      expect(soundBtn.getAttribute('tabindex')).toBe('0');
      expect(displayBtn.getAttribute('tabindex')).toBe('-1');

      // Second ArrowDown wraps back to row 0 (Display) and keeps focus.
      soundBtn.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      await Promise.resolve();

      expect(tabs.value()).toBe('display');
      expect(tabs.orderedRows().map(row => row.index)).toEqual([1, 0]);
      expect(document.activeElement).toBe(displayBtn);
    } finally {
      list.remove();
    }
  });
});
