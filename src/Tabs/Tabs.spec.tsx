import { createRef, useState } from 'react';
import { fireEvent, render } from '@testing-library/react';

import { Tab, TabBody, Tabs } from './Tabs';
import { renderWithTheme } from '../../test/utils';

describe('<Tabs />', () => {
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
    expect(list.current).toHaveClass('react95-tabs', 'list');
    expect(list.current).not.toHaveAttribute('data-multi-row');
    expect(tab.current).toBe(getByRole('tab', { selected: true }));
    expect(tab.current).toHaveClass('react95-tab', 'item');
    expect(tab.current).toHaveAttribute('aria-controls', 'panel');
    expect(tab.current).not.toHaveAttribute('value');
    expect(panel.current).toBe(getByRole('tabpanel', { name: 'Settings' }));
    expect(panel.current?.tagName).toBe('SECTION');
    expect(panel.current).toHaveClass('react95-tab-body', 'body');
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
      expect(rowElements[0]).toHaveClass('react95-tab-row');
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

      expect(rowElements?.pop()?.contains(selectedTab)).toBe(true);
    });
  });
});
