import { createRoot, createSignal, flush } from 'solid-js';
import { describe, expect, it, vi } from 'vitest';

import {
  TABS_CLASS_NAMES,
  createTabs,
  createTabsRef,
  type ResolvedTab,
  type TabDescriptor
} from './solid';

type SampleTab = TabDescriptor<string> & {
  readonly label: string;
};

const SAMPLE_ITEMS: readonly SampleTab[] = [
  { value: 'general', label: 'General' },
  { value: 'display', label: 'Display' },
  { value: 'sound', label: 'Sound', disabled: true },
  { value: 'network', label: 'Network' }
];

function findTab(
  tabs: readonly ResolvedTab<string, SampleTab>[],
  value: string
): ResolvedTab<string, SampleTab> {
  const match = tabs.find(tab => tab.value === value);
  if (!match) {
    throw new Error(`Missing tab "${value}"`);
  }
  return match;
}

function mountInRoot<T>(setup: () => T): {
  readonly result: T;
  readonly dispose: () => void;
} {
  let dispose = () => {};
  const result = createRoot(cleanup => {
    dispose = cleanup;
    return setup();
  });
  return { result, dispose };
}

describe('Tabs Solid adapter (kit95/tabs/solid)', () => {
  it('updates and disposes a styled ref with its reactive owner', () => {
    const host = document.createElement('div');
    const items = SAMPLE_ITEMS.map(item => ({ ...item, panel: item.label }));
    const { dispose } = mountInRoot(() => {
      const [value, setValue] = createSignal('general');
      createTabsRef(() => ({
        ariaLabel: 'Settings',
        items,
        value: value(),
        onChange: next => setValue(next)
      }))(host);
    });
    try {
      flush();
      const display = host.querySelector<HTMLButtonElement>(
        '[data-tab-value="display"]'
      );
      expect(display).toHaveClass('kit95-tab');
      display?.click();
      flush();
      expect(display).toHaveAttribute('aria-selected', 'true');
      expect(
        host.querySelector('[role="tabpanel"]:not([hidden])')
      ).toHaveTextContent('Display');
    } finally {
      dispose();
    }
    expect(host).toBeEmptyDOMElement();
  });

  it('supports uncontrolled state, roving tabIndex, and ignores disabled tabs', () => {
    const onChange = vi.fn();
    const { result: tabs, dispose } = mountInRoot(() =>
      createTabs({
        items: SAMPLE_ITEMS,
        defaultValue: 'general',
        idPrefix: 'solid-tabs',
        onChange
      })
    );

    try {
      expect(tabs.value()).toBe('general');
      expect(tabs.selectedTab()?.value).toBe('general');
      expect(tabs.focusableTab()?.value).toBe('general');
      expect(tabs.tabs().map(tab => tab.tabIndex)).toEqual([0, -1, -1, -1]);

      expect(tabs.select('sound')).toBe(false);
      expect(tabs.value()).toBe('general');
      expect(onChange).not.toHaveBeenCalled();

      expect(tabs.select('missing')).toBe(false);
      expect(tabs.value()).toBe('general');
      expect(tabs.selectedTab()?.value).toBe('general');
      expect(onChange).not.toHaveBeenCalled();

      expect(tabs.select('network')).toBe(true);
      flush();
      expect(tabs.value()).toBe('network');
      expect(tabs.tabs().map(tab => tab.tabIndex)).toEqual([-1, -1, -1, 0]);
      expect(onChange).toHaveBeenCalledWith('network', undefined);
    } finally {
      dispose();
    }
  });

  it('rejects missing and removed tab values in controlled and uncontrolled modes', () => {
    const uncontrolledOnChange = vi.fn();
    const controlledOnChange = vi.fn();

    const { result, dispose } = mountInRoot(() => {
      const [items, setItems] =
        createSignal<readonly SampleTab[]>(SAMPLE_ITEMS);
      const [selected, setSelected] = createSignal('general');

      const uncontrolled = createTabs({
        items,
        defaultValue: 'general',
        onChange: uncontrolledOnChange
      });

      const controlled = createTabs({
        items,
        value: selected,
        onChange: next => {
          controlledOnChange(next);
          setSelected(next);
        }
      });

      return { uncontrolled, controlled, selected, setItems };
    });

    try {
      const { uncontrolled, controlled, selected, setItems } = result;

      expect(uncontrolled.select('nonexistent')).toBe(false);
      expect(controlled.select('nonexistent')).toBe(false);
      expect(uncontrolled.value()).toBe('general');
      expect(selected()).toBe('general');
      expect(uncontrolledOnChange).not.toHaveBeenCalled();
      expect(controlledOnChange).not.toHaveBeenCalled();

      setItems(SAMPLE_ITEMS.filter(item => item.value !== 'network'));
      flush();

      expect(uncontrolled.select('network')).toBe(false);
      expect(controlled.select('network')).toBe(false);
      flush();

      expect(uncontrolled.value()).toBe('general');
      expect(uncontrolled.selectedTab()?.value).toBe('general');
      expect(selected()).toBe('general');
      expect(controlled.selectedTab()?.value).toBe('general');
      expect(uncontrolledOnChange).not.toHaveBeenCalled();
      expect(controlledOnChange).not.toHaveBeenCalled();
    } finally {
      dispose();
    }
  });

  it('supports controlled reactive signals for value, rows, orientation, and items', () => {
    const { result, dispose } = mountInRoot(() => {
      const [selected, setSelected] = createSignal('general');
      const [rows, setRows] = createSignal(2);
      const [orientation, setOrientation] = createSignal<
        'horizontal' | 'vertical'
      >('horizontal');
      const [items, setItems] =
        createSignal<readonly SampleTab[]>(SAMPLE_ITEMS);

      const tabs = createTabs({
        items,
        value: selected,
        rows,
        orientation,
        onChange: next => setSelected(next)
      });

      return { tabs, selected, setRows, setOrientation, setItems };
    });

    try {
      const { tabs, selected, setRows, setOrientation, setItems } = result;
      expect(tabs.isMultiRow()).toBe(true);
      expect(tabs.rowCount()).toBe(2);
      expect(tabs.orderedRows().map(row => row.index)).toEqual([1, 0]);
      expect(tabs.getListProps()['data-multi-row']).toBe('true');

      expect(tabs.select('network')).toBe(true);
      flush();
      expect(selected()).toBe('network');
      expect(tabs.orderedRows().map(row => row.index)).toEqual([0, 1]);

      setRows(1);
      setOrientation('vertical');
      flush();
      expect(tabs.isMultiRow()).toBe(false);
      expect(tabs.orientation()).toBe('vertical');
      expect(tabs.getListProps()['aria-orientation']).toBe('vertical');

      setItems([
        { value: 'alpha', label: 'Alpha' },
        { value: 'beta', label: 'Beta' }
      ]);
      flush();
      expect(tabs.tabs().map(tab => tab.value)).toEqual(['alpha', 'beta']);
      expect(tabs.focusableTab()?.value).toBe('alpha');
    } finally {
      dispose();
    }
  });

  it('uses Kit95 classes by default and honors styled: false', () => {
    const { result, dispose } = mountInRoot(() => ({
      headless: createTabs({
        styled: false,
        items: SAMPLE_ITEMS,
        defaultValue: 'general',
        rows: 2,
        idPrefix: 'headless'
      }),
      styled: createTabs({
        items: SAMPLE_ITEMS,
        defaultValue: 'general',
        rows: 2,
        idPrefix: 'styled'
      })
    }));

    try {
      const { headless, styled } = result;
      const firstHeadlessRow = headless.orderedRows()[0];
      const generalHeadless = findTab(headless.tabs(), 'general');
      expect(firstHeadlessRow).toBeDefined();
      expect(headless.getListProps().class).toBeUndefined();
      expect(
        firstHeadlessRow ? headless.getRowProps(firstHeadlessRow).class : null
      ).toBeUndefined();
      expect(headless.getTabProps(generalHeadless).class).toBeUndefined();
      expect(headless.getPanelProps(generalHeadless).class).toBeUndefined();

      expect(headless.getListProps({ className: 'custom-list' }).class).toBe(
        'custom-list'
      );

      const firstStyledRow = styled.orderedRows()[0];
      const generalStyled = findTab(styled.tabs(), 'general');
      expect(firstStyledRow).toBeDefined();
      expect(styled.getListProps().class).toBe(TABS_CLASS_NAMES.list);
      expect(
        firstStyledRow ? styled.getRowProps(firstStyledRow).class : null
      ).toBe(TABS_CLASS_NAMES.row);
      expect(styled.getTabProps(generalStyled).class).toBe(
        TABS_CLASS_NAMES.tab
      );
      expect(styled.getPanelProps(generalStyled).class).toBe(
        TABS_CLASS_NAMES.panel
      );
      expect(
        styled.getTabProps(generalStyled, { className: 'extra' }).class
      ).toBe(`${TABS_CLASS_NAMES.tab} extra`);
    } finally {
      dispose();
    }
  });

  it('blocks disabled tab clicks and omits href for disabled non-button tabs', () => {
    const onChange = vi.fn();
    const onClick = vi.fn();
    const onMouseDown = vi.fn();
    const { result: tabs, dispose } = mountInRoot(() =>
      createTabs({
        items: SAMPLE_ITEMS,
        defaultValue: 'general',
        onChange
      })
    );

    try {
      const display = tabs.getTabProps(findTab(tabs.tabs(), 'display'), {
        onClick: (_value, event) => event.preventDefault()
      });
      display.onClick(new MouseEvent('click', { cancelable: true }));
      flush();
      expect(tabs.value()).toBe('general');
      expect(onChange).not.toHaveBeenCalled();

      const disabledTab = findTab(tabs.tabs(), 'sound');
      const props = tabs.getTabProps(disabledTab, {
        nativeButton: false,
        nonButtonIntrinsic: true,
        href: '#sound',
        onClick,
        onMouseDown
      });

      expect(props.href).toBeUndefined();
      expect(props).not.toHaveProperty('type');
      expect(props.disabled).toBeUndefined();
      expect(props['aria-disabled']).toBe('true');
      expect(props['data-disabled']).toBe('');
      expect(props['data-tab-value']).toBe('sound');

      const mouseDownEvent = new MouseEvent('mousedown', { cancelable: true });
      props.onMouseDown(mouseDownEvent);
      expect(mouseDownEvent.defaultPrevented).toBe(true);
      expect(onMouseDown).not.toHaveBeenCalled();

      const clickEvent = new MouseEvent('click', { cancelable: true });
      props.onClick(clickEvent);
      expect(clickEvent.defaultPrevented).toBe(true);
      expect(onClick).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
    } finally {
      dispose();
    }
  });

  it('delegates keyboard navigation through getListProps().onKeyDown across multi-row DOM', () => {
    const { result: tabs, dispose } = mountInRoot(() =>
      createTabs({
        items: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
          { value: 'c', label: 'C' },
          { value: 'd', label: 'D' }
        ],
        defaultValue: 'a',
        rows: 2,
        idPrefix: 'kbd'
      })
    );

    const list = document.createElement('div');
    const listProps = tabs.getListProps();
    list.setAttribute('role', listProps.role);
    if (listProps['data-multi-row']) {
      list.setAttribute('data-multi-row', listProps['data-multi-row']);
    }

    const buttons = new Map<string, HTMLButtonElement>();
    for (const row of tabs.orderedRows()) {
      const rowEl = document.createElement('div');
      const rowProps = tabs.getRowProps(row);
      rowEl.setAttribute('data-row-index', rowProps['data-row-index']);
      for (const tab of row.tabs) {
        const btn = document.createElement('button');
        const tabProps = tabs.getTabProps(tab);
        btn.setAttribute('role', tabProps.role);
        btn.setAttribute('type', tabProps.type ?? 'button');
        if (tabProps.id) {
          btn.id = tabProps.id;
        }
        if (tabProps['data-tab-value']) {
          btn.dataset['tabValue'] = tabProps['data-tab-value'];
        }
        btn.setAttribute('aria-selected', tabProps['aria-selected']);
        btn.tabIndex = tabProps.tabindex;
        btn.addEventListener('click', event => tabProps.onClick(event));
        buttons.set(tab.value, btn);
        rowEl.appendChild(btn);
      }
      list.appendChild(rowEl);
    }

    document.body.appendChild(list);
    try {
      const tabA = buttons.get('a');
      const tabC = buttons.get('c');
      expect(tabA).toBeDefined();
      expect(tabC).toBeDefined();
      tabA?.focus();

      const userKeyDown = vi.fn();
      const keyEvent = new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        cancelable: true
      });
      Object.defineProperty(keyEvent, 'target', { value: tabA });
      tabs.getListProps({ onKeyDown: userKeyDown }).onKeyDown(keyEvent);
      flush();

      expect(userKeyDown).toHaveBeenCalledWith(keyEvent);
      expect(keyEvent.defaultPrevented).toBe(true);
      expect(tabs.value()).toBe('c');
      expect(document.activeElement).toBe(tabC);
    } finally {
      list.remove();
      dispose();
    }
  });
});
