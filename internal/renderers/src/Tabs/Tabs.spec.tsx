import { fireEvent, render } from '@testing-library/react';
import { Tab as RootTab, Tabs as RootTabs } from 'kit95';
import { createRef, forwardRef, useState } from 'react';

import { renderWithTheme } from '../../test/utils';
import { handleTabKeyDown } from './keyboard';
import { Tab, TabBody, Tabs } from './Tabs';

describe('<Tabs />', () => {
  it('leaves candidate selection to the input method and forwards the keys', () => {
    const onChange = vi.fn();
    const onKeyDown = vi.fn();
    const { getByRole } = render(
      <Tabs value='draft' onChange={onChange} onKeyDown={onKeyDown}>
        <Tab value='draft'>Draft</Tab>
        <Tab value='review'>Review</Tab>
      </Tabs>
    );
    const draft = getByRole('tab', { name: 'Draft' });
    draft.focus();
    expect(
      fireEvent.keyDown(draft, { key: 'ArrowRight', isComposing: true })
    ).toBe(true);
    expect(fireEvent.keyDown(draft, { key: 'End', keyCode: 229 })).toBe(true);
    expect(draft).toHaveFocus();
    expect(onKeyDown).toHaveBeenCalledTimes(2);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('activates a link with Space and a custom tab with Enter', () => {
    const change = vi.fn<(value: string) => void>();
    const { getByRole } = render(
      <Tabs value='draft' onChange={change}>
        <Tab value='draft'>Draft</Tab>
        <Tab as='a' href='#paper' value='paper'>
          Paper
        </Tab>
        <Tab as='div' value='layout'>
          Layout
        </Tab>
      </Tabs>
    );
    const link = getByRole('tab', { name: 'Paper' });
    const layout = getByRole('tab', { name: 'Layout' });
    link.focus();
    expect(fireEvent.keyDown(link, { key: ' ', isComposing: true })).toBe(true);
    expect(fireEvent.keyDown(link, { key: ' ', keyCode: 229 })).toBe(true);
    expect(fireEvent.keyDown(link, { key: ' ', ctrlKey: true })).toBe(true);
    // The browser supplies Enter on a link and both activation keys on a button.
    expect(fireEvent.keyDown(link, { key: 'Enter' })).toBe(true);
    expect(
      fireEvent.keyDown(getByRole('tab', { name: 'Draft' }), { key: ' ' })
    ).toBe(true);
    expect(change).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(link, { key: ' ' })).toBe(false);
    expect(fireEvent.keyDown(layout, { key: 'Enter' })).toBe(false);
    expect(fireEvent.keyDown(layout, { key: 'Spacebar' })).toBe(false);
    expect(change.mock.calls.map(([value]) => value)).toEqual([
      'paper',
      'layout',
      'layout'
    ]);
    expect(getByRole('tab', { selected: true })).toHaveTextContent('Draft');
  });

  it('distinguishes canceling a tab click from canceling navigation after selection', () => {
    const change = vi.fn((_value: string, event: React.MouseEvent) =>
      event.preventDefault()
    );
    let blocked = true;
    const { getByRole } = render(
      <Tabs value='draft' onChange={change}>
        <Tab value='draft'>Draft</Tab>
        <Tab
          as='a'
          href='#paper'
          value='paper'
          onClick={(_value, event) => {
            if (blocked) event.preventDefault();
          }}
        >
          Paper
        </Tab>
      </Tabs>
    );
    const link = getByRole('tab', { name: 'Paper' });
    expect(fireEvent.click(link)).toBe(false);
    fireEvent.keyDown(link, { key: ' ' });
    expect(change).not.toHaveBeenCalled();
    blocked = false;
    expect(fireEvent.click(link)).toBe(false);
    expect(change).toHaveBeenCalledExactlyOnceWith('paper', expect.anything());
  });

  it('lets the tab and the list veto custom keyboard activation', () => {
    const change = vi.fn();
    const { getByRole } = render(
      <Tabs
        value='draft'
        onChange={change}
        onKeyDown={event => {
          if (event.key === 'Enter') event.preventDefault();
        }}
      >
        <Tab
          as='div'
          value='draft'
          onKeyDown={event => {
            if (event.key === ' ') event.preventDefault();
          }}
        >
          Draft
        </Tab>
        <Tab as='a' value='layout' aria-disabled='true'>
          Layout
        </Tab>
      </Tabs>
    );
    const draft = getByRole('tab', { name: 'Draft' });
    const disabled = getByRole('tab', { name: 'Layout' });
    const click = vi.fn();
    disabled.addEventListener('click', click);
    fireEvent.keyDown(draft, { key: 'Enter' });
    fireEvent.keyDown(draft, { key: ' ' });
    fireEvent.keyDown(disabled, { key: ' ' });
    expect(click).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  });

  it('keeps refs, classes and accessible relationships without a provider', () => {
    const list = createRef<HTMLDivElement>();
    const tab = createRef<HTMLButtonElement>();
    const panel = createRef<HTMLDivElement>();
    const onChange = vi.fn();
    const { getByRole } = render(
      <>
        <Tabs ref={list} value='a' className='list' onChange={onChange}>
          <Tab
            ref={tab}
            value='a'
            className='item'
            id='a'
            aria-controls='panel'
          >
            Settings
          </Tab>
          <Tab disabled value='b'>
            Other
          </Tab>
        </Tabs>
        <TabBody
          as='section'
          ref={panel}
          className='body'
          id='panel'
          role='tabpanel'
          aria-labelledby='a'
        >
          Content
        </TabBody>
      </>
    );

    expect(list.current).toBe(getByRole('tablist'));
    expect(list.current).toHaveClass('kit95-tabs', 'list');
    expect(list.current).not.toHaveAttribute('data-multi-row');
    expect(list.current).toHaveAttribute('tabindex', '-1');
    expect(tab.current).toHaveAttribute('tabindex', '0');
    expect(tab.current).toBe(getByRole('tab', { selected: true }));
    expect(tab.current).toHaveClass('kit95-tab', 'item');
    expect(tab.current).toHaveAttribute('aria-controls', 'panel');
    expect(tab.current).not.toHaveAttribute('value');
    expect(panel.current).toBe(getByRole('tabpanel', { name: 'Settings' }));
    expect(panel.current?.tagName).toBe('SECTION');
    expect(panel.current).toHaveClass('kit95-tab-body', 'body');
    getByRole('tab', { name: 'Other' }).click();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(['ltr', 'rtl'] as const)(
    'moves one tab stop across reordered %s rows and skips disabled tabs',
    direction => {
      function Example() {
        const [value, setValue] = useState('A');
        return (
          <Tabs
            rows={2}
            style={{ direction }}
            value={value}
            onChange={setValue}
          >
            <Tab value='A'>A</Tab>
            <Tab disabled value='B'>
              B
            </Tab>
            <Tab value='C'>C</Tab>
            <Tab value='D'>D</Tab>
            <Tab aria-disabled='true' value='E'>
              E
            </Tab>
            <Tab value='F'>F</Tab>
          </Tabs>
        );
      }
      const { getByRole, getAllByRole } = render(<Example />);
      getByRole('tab', { name: 'A' }).focus();
      const move = (key: string, name: string) => {
        fireEvent.keyDown(getByRole('tab', { selected: true }), { key });
        const active = getByRole('tab', { name, selected: true });
        expect(active).toHaveFocus();
        expect(getAllByRole('tab').filter(tab => tab.tabIndex === 0)).toEqual([
          active
        ]);
        expect(active.parentElement).toBe(
          getByRole('tablist').lastElementChild
        );
      };
      const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      move(forward, 'C');
      move(forward, 'D');
      move('ArrowUp', 'A');
      move(direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft', 'F');
      move('Home', 'A');
      move('End', 'F');
      move('ArrowDown', 'C');
    }
  );

  it('falls back to the first enabled tab and respects cancelled key events', () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <Tabs value='a' onChange={onChange} onKeyDown={e => e.preventDefault()}>
        <Tab disabled value='a'>
          A
        </Tab>
        <Tab value='b'>B</Tab>
        <Tab value='c'>C</Tab>
      </Tabs>
    );
    const b = getByRole('tab', { name: 'B' });
    expect(b.tabIndex).toBe(0);
    fireEvent.keyDown(b, { key: 'End' });
    expect(onChange).not.toHaveBeenCalled();
  });

  describe('prop: children', () => {
    it('should accept a null child', () => {
      const { getAllByRole } = renderWithTheme(
        <Tabs value={0}>
          {null}
          <Tab />
        </Tabs>
      );
      expect(getAllByRole('tab').length).toBe(1);
    });
  });

  describe('prop: value', () => {
    const tabs = (
      <Tabs value={1}>
        <Tab value={0} />
        <Tab value={1} />
      </Tabs>
    );

    it('should pass selected prop to children', () => {
      const { getAllByRole } = renderWithTheme(tabs);
      const tabElements = getAllByRole('tab');
      expect(tabElements[0]).toHaveAttribute('aria-selected', 'false');
      expect(tabElements[1]).toHaveAttribute('aria-selected', 'true');
    });

    it('should accept any value as selected tab value', () => {
      const tab0 = {};
      const tab1 = {};
      expect(tab0).not.toBe(tab1);

      const { getAllByRole } = renderWithTheme(
        <Tabs value={tab0}>
          <Tab value={tab0} />
          <Tab value={tab1} />
        </Tabs>
      );
      const tabElements = getAllByRole('tab');
      expect(tabElements[0]).toHaveAttribute('aria-selected', 'true');
      expect(tabElements[1]).toHaveAttribute('aria-selected', 'false');
    });
  });
  describe('prop: onChange', () => {
    it('should call onChange when clicking', () => {
      const handleChange = vi.fn();
      const { getAllByRole } = renderWithTheme(
        <Tabs value={0} onChange={handleChange}>
          <Tab value={0} />
          <Tab value={1} />
        </Tabs>
      );

      const [, secondTab] = getAllByRole('tab');
      if (!secondTab) {
        throw new Error('Expected second tab');
      }
      fireEvent.click(secondTab);
      expect(handleChange).toBeCalledTimes(1);
      expect(handleChange.mock.calls[0]?.[0]).toBe(1);
    });
  });

  describe('prop: rows', () => {
    it('should render specified number of rows', () => {
      const tabs = (
        <Tabs value={1} rows={4}>
          {/* row 1 */}
          <Tab value={0} />
          <Tab value={1} />
          <Tab value={3} />

          {/* row 2 */}
          <Tab value={4} />
          <Tab value={5} />

          {/* row 3  */}
          <Tab value={6} />
          <Tab value={7} />

          {/* row 4 */}
          <Tab value={8} />
          <Tab value={9} />
        </Tabs>
      );
      const { getAllByTestId } = renderWithTheme(tabs);
      const rowElements = getAllByTestId('tab-row');
      expect(rowElements.length).toBe(4);
      expect(rowElements[0]).toHaveClass('kit95-tab-row');
      expect(rowElements[0]?.parentElement).toHaveAttribute(
        'data-multi-row',
        'true'
      );
    });

    it('row containing currently selected tab should be at the bottom (last row)', () => {
      const tabs = (
        <Tabs value={4} rows={3}>
          <Tab value={0} />
          <Tab value={1} />
          <Tab value={3} />

          <Tab value={4} />
          <Tab value={5} />
          <Tab value={6} />

          <Tab value={7} />
          <Tab value={8} />
          <Tab value={9} />
        </Tabs>
      );
      const { container, getAllByTestId } = renderWithTheme(tabs);
      const rowElements = getAllByTestId('tab-row');
      const selectedTab = container.querySelector('[aria-selected=true]');

      expect(rowElements.pop()?.contains(selectedTab)).toBe(true);
    });
  });

  describe('disabled polymorphic tabs', () => {
    const CustomDivTab = forwardRef<
      HTMLDivElement,
      React.HTMLAttributes<HTMLDivElement>
    >(({ children, ...props }, ref) => (
      <div ref={ref} {...props}>
        {children}
      </div>
    ));
    CustomDivTab.displayName = 'CustomDivTab';

    const CustomButtonTab = forwardRef<
      HTMLButtonElement,
      React.ButtonHTMLAttributes<HTMLButtonElement>
    >(({ children, ...props }, ref) => (
      <button ref={ref} {...props}>
        {children}
      </button>
    ));
    CustomButtonTab.displayName = 'CustomButtonTab';

    it('prevents activation, anchor navigation, and roving focus on disabled native, div, anchor, and custom tabs', () => {
      const customDivRef = createRef<HTMLButtonElement>();
      const customButtonRef = createRef<HTMLButtonElement>();
      const onChange = vi.fn();
      const tabClick = vi.fn();
      const { getByRole } = render(
        <Tabs value='a' onChange={onChange}>
          <Tab value='a'>A</Tab>
          <Tab as='button' disabled value='native' onClick={tabClick}>
            Native
          </Tab>
          <Tab as='div' disabled value='div' onClick={tabClick}>
            Div
          </Tab>
          <Tab as='a' href='#anchor' disabled value='anchor' onClick={tabClick}>
            Anchor
          </Tab>
          <Tab
            as={CustomDivTab}
            ref={customDivRef}
            disabled
            value='custom-div'
            onClick={tabClick}
          >
            Custom Div
          </Tab>
          <Tab
            as={CustomButtonTab}
            ref={customButtonRef}
            disabled
            value='custom-button'
            onClick={tabClick}
          >
            Custom Button
          </Tab>
          <Tab value='z'>Z</Tab>
        </Tabs>
      );

      const tabA = getByRole('tab', { name: 'A' });
      const nativeTab = getByRole('tab', { name: 'Native' });
      const divTab = getByRole('tab', { name: 'Div' });
      const anchorTab = getByRole('tab', { name: 'Anchor' });
      const customDivTab = getByRole('tab', { name: 'Custom Div' });
      const customButtonTab = getByRole('tab', { name: 'Custom Button' });
      const tabZ = getByRole('tab', { name: 'Z' });

      expect(customDivRef.current).toBe(customDivTab);
      expect(customButtonRef.current).toBe(customButtonTab);

      expect(nativeTab).toBeDisabled();
      expect(nativeTab).not.toHaveAttribute('aria-disabled');

      expect(divTab).toHaveAttribute('aria-disabled', 'true');
      expect(divTab).not.toHaveAttribute('disabled');

      expect(anchorTab).toHaveAttribute('aria-disabled', 'true');
      expect(anchorTab).not.toHaveAttribute('disabled');
      expect(anchorTab).not.toHaveAttribute('href');

      expect(customDivTab).toHaveAttribute('aria-disabled', 'true');
      expect(customButtonTab).toBeDisabled();
      expect(customButtonTab).toHaveAttribute('aria-disabled', 'true');

      for (const disabledTab of [
        nativeTab,
        divTab,
        anchorTab,
        customDivTab,
        customButtonTab
      ]) {
        expect(disabledTab.tabIndex).toBe(-1);
        const mouseDownEvent = new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true
        });
        disabledTab.dispatchEvent(mouseDownEvent);
        fireEvent.click(disabledTab);
      }

      const divMouseDown = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true
      });
      divTab.dispatchEvent(divMouseDown);
      expect(divMouseDown.defaultPrevented).toBe(true);

      const anchorMouseDown = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true
      });
      anchorTab.dispatchEvent(anchorMouseDown);
      expect(anchorMouseDown.defaultPrevented).toBe(true);

      const anchorClick = new MouseEvent('click', {
        bubbles: true,
        cancelable: true
      });
      anchorTab.dispatchEvent(anchorClick);
      expect(anchorClick.defaultPrevented).toBe(true);

      expect(tabClick).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();

      tabA.focus();
      fireEvent.keyDown(tabA, { key: 'ArrowRight' });
      expect(tabZ).toHaveFocus();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0]?.[0]).toBe('z');
    });

    it('preserves explicit aria-disabled values while keeping Tabs, Tab, and keyboard navigation aligned', () => {
      const onChange = vi.fn();
      const { getByRole } = render(
        <Tabs value='start' onChange={onChange}>
          <Tab value='start'>Start</Tab>
          <Tab as='div' disabled aria-disabled='false' value='div-override'>
            Div Override
          </Tab>
          <Tab as='a' href='#aria-disabled' aria-disabled='true' value='aria-a'>
            Aria Anchor
          </Tab>
          <Tab disabled aria-disabled='true' value='native-aria'>
            Native Aria
          </Tab>
          <Tab value='end'>End</Tab>
        </Tabs>
      );

      const startTab = getByRole('tab', { name: 'Start' });
      const divOverride = getByRole('tab', { name: 'Div Override' });
      const ariaAnchor = getByRole('tab', { name: 'Aria Anchor' });
      const nativeAria = getByRole('tab', { name: 'Native Aria' });
      const endTab = getByRole('tab', { name: 'End' });

      expect(divOverride).toHaveAttribute('aria-disabled', 'false');
      expect(divOverride).toHaveAttribute('data-disabled', '');
      expect(divOverride.tabIndex).toBe(-1);

      expect(ariaAnchor).toHaveAttribute('aria-disabled', 'true');
      expect(ariaAnchor).not.toHaveAttribute('href');
      expect(ariaAnchor.tabIndex).toBe(-1);

      expect(nativeAria).toBeDisabled();
      expect(nativeAria).toHaveAttribute('aria-disabled', 'true');
      expect(nativeAria.tabIndex).toBe(-1);

      const anchorClick = new MouseEvent('click', {
        bubbles: true,
        cancelable: true
      });
      ariaAnchor.dispatchEvent(anchorClick);
      expect(anchorClick.defaultPrevented).toBe(true);

      fireEvent.click(divOverride);
      fireEvent.click(nativeAria);
      expect(onChange).not.toHaveBeenCalled();

      startTab.focus();
      fireEvent.keyDown(startTab, { key: 'ArrowRight' });
      expect(endTab).toHaveFocus();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0]?.[0]).toBe('end');

      fireEvent.keyDown(endTab, { key: 'Home' });
      expect(startTab).toHaveFocus();
      fireEvent.keyDown(startTab, { key: 'End' });
      expect(endTab).toHaveFocus();
    });

    it('handles mixed enabled, disabled, hidden, and aria-disabled polymorphic tabs across rows', () => {
      function MixedExample() {
        const [value, setValue] = useState('first');
        return (
          <Tabs rows={2} value={value} onChange={setValue}>
            <Tab as='a' href='#first' value='first'>
              First
            </Tab>
            <Tab as='div' disabled value='disabled-div'>
              Disabled Div
            </Tab>
            <Tab as='a' href='#hidden' hidden value='hidden-a'>
              Hidden Anchor
            </Tab>
            <Tab as={CustomDivTab} aria-disabled='true' value='aria-custom'>
              Aria Custom
            </Tab>
            <Tab as='div' value='middle'>
              Middle
            </Tab>
            <Tab as='a' href='#last' disabled value='disabled-last'>
              Disabled Last
            </Tab>
          </Tabs>
        );
      }

      const { getByRole } = render(<MixedExample />);
      const first = getByRole('tab', { name: 'First' });
      const middle = getByRole('tab', { name: 'Middle' });

      expect(first.tabIndex).toBe(0);
      expect(middle.tabIndex).toBe(-1);

      first.focus();
      fireEvent.keyDown(first, { key: 'End' });
      expect(middle).toHaveFocus();
      expect(middle).toHaveAttribute('aria-selected', 'true');

      fireEvent.keyDown(middle, { key: 'Home' });
      expect(first).toHaveFocus();
      expect(first).toHaveAttribute('aria-selected', 'true');

      fireEvent.keyDown(first, { key: 'ArrowDown' });
      expect(middle).toHaveFocus();
      expect(middle).toHaveAttribute('aria-selected', 'true');
    });

    it('does not throw or activate any tab when all tabs are disabled', () => {
      const onChange = vi.fn();
      const { getAllByRole } = render(
        <Tabs value='a' onChange={onChange}>
          <Tab disabled value='a'>
            A
          </Tab>
          <Tab as='div' disabled value='b'>
            B
          </Tab>
          <Tab as='a' href='#c' disabled value='c'>
            C
          </Tab>
          <Tab as={CustomDivTab} disabled value='d'>
            D
          </Tab>
        </Tabs>
      );

      const allTabs = getAllByRole('tab');
      for (const tab of allTabs) {
        expect(tab.tabIndex).toBe(-1);
        fireEvent.click(tab);
        for (const key of [
          'Home',
          'End',
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown'
        ]) {
          expect(() => fireEvent.keyDown(tab, { key })).not.toThrow();
        }
      }
      expect(onChange).not.toHaveBeenCalled();
    });

    it('preserves consumer Tab onClick handlers for enabled tabs and blocks them when disabled', () => {
      const onChange = vi.fn();
      const enabledClick = vi.fn();
      const disabledClick = vi.fn();
      const { getByRole } = render(
        <Tabs value='a' onChange={onChange}>
          <Tab value='a'>A</Tab>
          <Tab as='div' value='b' onClick={enabledClick}>
            B
          </Tab>
          <Tab as='div' disabled value='c' onClick={disabledClick}>
            C
          </Tab>
        </Tabs>
      );

      fireEvent.click(getByRole('tab', { name: 'C' }));
      expect(disabledClick).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();

      fireEvent.click(getByRole('tab', { name: 'B' }));
      expect(enabledClick).toHaveBeenCalledTimes(1);
      expect(enabledClick.mock.calls[0]?.[0]).toBe('b');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0]?.[0]).toBe('b');
    });

    it('skips disabled, aria-disabled, data-disabled, and hidden tabs in plain HTML handleTabKeyDown', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <div role="tablist" class="kit95-tabs">
          <div class="kit95-tab-row" data-row-index="0">
            <button role="tab" tabindex="0">First</button>
            <button role="tab" disabled tabindex="-1">Disabled Button</button>
            <a role="tab" href="#disabled" aria-disabled="true" tabindex="-1">Disabled Anchor</a>
            <div role="tab" data-disabled tabindex="-1">Data Disabled</div>
            <div role="tab" hidden tabindex="-1">Hidden</div>
            <div role="tab" tabindex="-1">Last</div>
          </div>
        </div>
      `;
      document.body.appendChild(container);
      const list = container.querySelector<HTMLElement>('[role="tablist"]');
      const tabs = Array.from(
        container.querySelectorAll<HTMLElement>('[role="tab"]')
      );
      const first = tabs[0];
      const last = tabs[5];
      const onLastClick = vi.fn();
      if (!list || !first || !last) {
        throw new Error('Expected plain HTML tabs');
      }
      last.addEventListener('click', onLastClick);
      list.addEventListener('keydown', handleTabKeyDown);

      first.focus();
      first.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      );

      expect(last).toHaveFocus();
      expect(onLastClick).toHaveBeenCalledTimes(1);
      container.remove();
    });

    it('enforces disabled polymorphic tab behavior for root Tabs exports', () => {
      const onChange = vi.fn();
      const { getByRole } = render(
        <RootTabs value='a' onChange={onChange}>
          <RootTab value='a'>A</RootTab>
          <RootTab as='div' disabled value='div'>
            Root Div
          </RootTab>
          <RootTab as='a' href='#root-anchor' disabled value='anchor'>
            Root Anchor
          </RootTab>
          <RootTab as={CustomDivTab} disabled value='custom'>
            Root Custom
          </RootTab>
          <RootTab value='z'>Z</RootTab>
        </RootTabs>
      );

      const tabA = getByRole('tab', { name: 'A' });
      const rootDiv = getByRole('tab', { name: 'Root Div' });
      const rootAnchor = getByRole('tab', { name: 'Root Anchor' });
      const rootCustom = getByRole('tab', { name: 'Root Custom' });
      const tabZ = getByRole('tab', { name: 'Z' });

      expect(rootDiv).toHaveAttribute('aria-disabled', 'true');
      expect(rootDiv).not.toHaveAttribute('disabled');
      expect(rootAnchor).toHaveAttribute('aria-disabled', 'true');
      expect(rootAnchor).not.toHaveAttribute('disabled');
      expect(rootCustom).toHaveAttribute('aria-disabled', 'true');

      const anchorClick = new MouseEvent('click', {
        bubbles: true,
        cancelable: true
      });
      rootAnchor.dispatchEvent(anchorClick);
      expect(anchorClick.defaultPrevented).toBe(true);

      fireEvent.click(rootDiv);
      fireEvent.click(rootCustom);
      expect(onChange).not.toHaveBeenCalled();

      tabA.focus();
      fireEvent.keyDown(tabA, { key: 'ArrowRight' });
      expect(tabZ).toHaveFocus();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0]?.[0]).toBe('z');
    });
  });
});
