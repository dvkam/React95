import { fireEvent, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { injectStyle } from '../../test/injectStyle';
import { renderWithTheme } from '../../test/utils';
import themes from '../common/themes';
import { cssVarTheme } from '../common/themes/css';
import { Tree, TreeView as ThemedTreeView } from '../index';
import { TreeView } from './TreeView';

import css from './TreeView.css?raw';

beforeAll(() => injectStyle(css));

const categories = [
  {
    id: 'beverages',
    label: 'Beverages',
    icon: <>🥤</>,
    items: [
      {
        id: 'juices',
        label: 'Juices',
        icon: <>🧃</>,
        items: [
          { id: 'apple-juice', label: 'Apple juice', icon: <>🍎</> },
          { id: 'orange-juice', label: 'Orange juice', icon: <>🍊</> },
          { id: 'strawberry-juice', label: 'Strawberry juice', icon: <>🍓</> }
        ]
      },
      {
        id: 'coffee',
        label: 'Coffee',
        icon: <>☕</>,
        items: [
          { id: 'latte', label: 'Latte', icon: <>☕</> },
          { id: 'espresso', label: 'Espresso', icon: <>☕</> }
        ]
      }
    ]
  },
  {
    id: 'dairy',
    label: 'Dairy',
    icon: <>🧈</>,
    items: [
      {
        id: 'cheeses',
        label: 'Cheeses',
        icon: <>🧀</>,
        items: [
          { id: 'goat-cheese', label: 'Goat cheese', icon: <>🧀</> },
          { id: 'camembert-cheese', label: 'Camembert', icon: <>🧀</> },
          { id: 'cheddar-cheese', label: 'Cheddar', icon: <>🧀</> }
        ]
      },
      {
        id: 'milk',
        label: 'Milk',
        icon: <>🥛</>,
        items: [
          { id: 'cow-milk', label: 'Cow Milk', icon: <>🐄</> },
          { id: 'soya-milk', label: 'Soya milk', icon: <>🥛</> },
          { id: 'oat-milk', label: 'Oat milk', icon: <>🥛</> }
        ]
      }
    ]
  }
];

describe('<TreeView />', () => {
  describe('prop: onNodeSelect', () => {
    it('should call onNodeSelect when uncontrolled', () => {
      const onNodeSelect = vi.fn((_: unknown, id: string) => id);

      const { getByText } = renderWithTheme(
        <TreeView tree={categories} onNodeSelect={onNodeSelect} />
      );

      getByText('Beverages').click();

      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeSelect.mock.results[0]?.value).toBe('beverages');
    });

    it('should call onNodeSelect when controlled', () => {
      const onNodeSelect = vi.fn((_: unknown, id: string) => id);

      const { getByText } = renderWithTheme(
        <TreeView
          tree={categories}
          selected='dairy'
          onNodeSelect={onNodeSelect}
        />
      );

      getByText('Beverages').click();

      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeSelect.mock.results[0]?.value).toBe('beverages');
    });
  });

  describe('prop: onNodeToggle', () => {
    it('should call onNodeToggle when uncontrolled', () => {
      const onNodeToggle = vi.fn((_: unknown, ids: string[]) => ids);

      const { getByText } = renderWithTheme(
        <TreeView tree={categories} onNodeToggle={onNodeToggle} />
      );

      getByText('Beverages').click();

      expect(onNodeToggle).toHaveBeenCalledTimes(1);
      expect(onNodeToggle.mock.results[0]?.value).toStrictEqual(['beverages']);
    });

    it('should call onNodeToggle when controlled', () => {
      const onNodeToggle = vi.fn((_: unknown, ids: string[]) => ids);

      const { getByText } = renderWithTheme(
        <TreeView
          tree={categories}
          expanded={['dairy']}
          onNodeToggle={onNodeToggle}
        />
      );

      getByText('Beverages').click();

      expect(onNodeToggle).toHaveBeenCalledTimes(1);
      expect(onNodeToggle.mock.results[0]?.value).toStrictEqual([
        'dairy',
        'beverages'
      ]);
    });
  });

  describe('prop: disabled', () => {
    it('should disable the whole tree', () => {
      const onNodeSelect = vi.fn((_: unknown, id: string) => id);
      const onNodeToggle = vi.fn((_: unknown, ids: string[]) => ids);

      const { getByText } = renderWithTheme(
        <TreeView
          disabled
          tree={categories}
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );

      getByText('Beverages').click();

      expect(onNodeSelect).not.toHaveBeenCalled();
      expect(onNodeToggle).not.toHaveBeenCalled();
    });

    it('should disable a tree item', () => {
      const onNodeSelect = vi.fn((_: unknown, id: string) => id);
      const onNodeToggle = vi.fn((_: unknown, ids: string[]) => ids);
      const modifiedTree = categories.map((item, index) =>
        index !== 0 ? item : { ...item, disabled: true }
      );

      const { getByText } = renderWithTheme(
        <TreeView
          tree={modifiedTree}
          onNodeSelect={onNodeSelect}
          onNodeToggle={onNodeToggle}
        />
      );

      getByText('Beverages').click();

      expect(onNodeSelect).not.toHaveBeenCalled();
      expect(onNodeToggle).not.toHaveBeenCalled();

      getByText('Dairy').click();

      expect(onNodeSelect).toHaveBeenCalledTimes(1);
      expect(onNodeToggle).toHaveBeenCalledTimes(1);
    });
  });

  it('uses one tab stop and separates arrow navigation from selection', () => {
    const select = vi.fn();
    const toggle = vi.fn();
    const { getByRole, container } = render(
      <TreeView
        tree={categories}
        onNodeSelect={select}
        onNodeToggle={toggle}
        aria-label='Catalog'
      />
    );
    const tree = getByRole('tree', { name: 'Catalog' });
    const root = getByRole('treeitem', { name: 'Beverages' });
    expect(root.tabIndex).toBe(0);
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    root.focus();
    const key = (value: string) =>
      fireEvent.keyDown(document.activeElement ?? tree, { key: value });
    key('ArrowRight');
    expect(root).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(select).not.toHaveBeenCalled();
    key('ArrowRight');
    const juices = getByRole('treeitem', { name: 'Juices' });
    expect(juices).toHaveFocus();
    key('Enter');
    expect(select).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'click' }),
      'juices'
    );
    expect(juices).toHaveAttribute('aria-selected', 'true');
    key('ArrowDown');
    const juice = getByRole('treeitem', { name: 'Apple juice' });
    expect(juice).toHaveFocus();
    expect(juice).not.toHaveAttribute('aria-expanded');
    key(' ');
    expect(juice).toHaveAttribute('aria-selected', 'true');
    key('ArrowLeft');
    expect(juices).toHaveFocus();
    key('ArrowLeft');
    expect(juices).toHaveAttribute('aria-expanded', 'false');
    key('End');
    expect(getByRole('treeitem', { name: 'Dairy' })).toHaveFocus();
    key('Home');
    expect(root).toHaveFocus();
    key('c');
    expect(getByRole('treeitem', { name: 'Coffee' })).toHaveFocus();
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });

  it('allows a parent to cancel navigation', () => {
    const { getByRole } = render(
      <TreeView tree={categories} onKeyDown={event => event.preventDefault()} />
    );
    const first = getByRole('treeitem', { name: 'Beverages' });
    first.focus();
    fireEvent.keyDown(first, { key: 'End' });
    expect(first).toHaveFocus();
  });

  it('keeps selection visible after focus moves to another item', () => {
    const { getByRole, getByText } = render(
      <TreeView tree={categories} defaultSelected='beverages' />
    );
    const selected = getByRole('treeitem', { name: 'Beverages' });
    selected.focus();
    fireEvent.keyDown(selected, { key: 'ArrowDown' });
    expect(getByRole('treeitem', { name: 'Dairy' })).toHaveFocus();
    expect(selected).toHaveAttribute('aria-selected', 'true');
    const selectedStyle = getComputedStyle(getByText('Beverages'));
    const focusedStyle = getComputedStyle(getByText('Dairy'));
    expect(selectedStyle.backgroundColor).toBe('rgb(6, 0, 132)');
    expect(selectedStyle.outlineStyle).toBe('none');
    expect(focusedStyle.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(focusedStyle.outlineStyle).toBe('dotted');
  });

  it('restores focus to a visible ancestor when a controlled branch closes', () => {
    const renderTree = (expanded: string[]) => (
      <TreeView
        tree={categories}
        expanded={expanded}
        defaultSelected='apple-juice'
        onNodeToggle={() => {}}
      />
    );
    const { getByRole, rerender } = render(renderTree(['beverages', 'juices']));
    const apple = getByRole('treeitem', { name: 'Apple juice' });
    expect(apple.tabIndex).toBe(0);
    apple.focus();
    rerender(renderTree(['beverages']));
    expect(getByRole('treeitem', { name: 'Juices' })).toHaveFocus();
    rerender(renderTree([]));
    expect(getByRole('treeitem', { name: 'Beverages' })).toHaveFocus();
  });

  it('skips disabled subtrees and keeps numeric IDs distinct from labels', () => {
    const select = vi.fn();
    const { getAllByRole, getByRole } = render(
      <TreeView
        tree={[
          { id: 1, label: 'Start' },
          {
            id: 2,
            label: 'Closed',
            disabled: true,
            items: [{ id: 3, label: 'Ignore' }]
          },
          { id: 4, label: 'Start' }
        ]}
        onNodeSelect={select}
        defaultExpanded={[2]}
      />
    );
    const stops = getAllByRole('treeitem', { name: 'Start' });
    const [first, second] = stops;
    if (!first || !second) throw new Error('Missing tree items');
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(second).toHaveFocus();
    fireEvent.keyDown(second, { key: 'Enter' });
    expect(select).toHaveBeenCalledWith(expect.anything(), 4);
    expect(getByRole('treeitem', { name: 'Ignore' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });

  describe('markup and root compatibility', () => {
    it('renders leaf nodes as buttons with data-disabled and branch nodes as labels', () => {
      const { getByText } = renderWithTheme(
        <TreeView
          disabled
          expanded={['beverages', 'juices']}
          tree={categories}
        />
      );

      const branchLabel = getByText('Beverages').closest('.kit95-switch');
      expect(branchLabel?.tagName).toBe('LABEL');
      expect(branchLabel).toHaveAttribute('data-disabled', '');

      const leafButton = getByText('Apple juice').closest('.kit95-switch');
      expect(leafButton?.tagName).toBe('BUTTON');
      expect(leafButton).toHaveAttribute('data-disabled', '');
      expect(leafButton).toBeDisabled();
      expect(leafButton).toHaveAttribute('type', 'button');
    });

    it('keeps the Tree alias and emits one set of themed rules before overrides in SSR', () => {
      expect(Tree).toBe(ThemedTreeView);
      const CustomTree = styled(Tree)`
        padding: 7px;
      `;
      const sheet = new ServerStyleSheet();
      try {
        renderToString(
          sheet.collectStyles(
            <>
              <ThemeProvider theme={themes.tokyoDark}>
                <CustomTree tree={categories} />
              </ThemeProvider>
              <ThemeProvider theme={cssVarTheme}>
                <CustomTree tree={categories} />
              </ThemeProvider>
            </>
          )
        );

        const styles = sheet.getStyleTags();
        expect(styles).toContain(
          `--kit95-material-text:${themes.tokyoDark.materialText}`
        );
        expect(styles).not.toContain(
          '--kit95-material-text:var(--kit95-material-text)'
        );
        expect(styles.match(/isolation:isolate;/g)).toHaveLength(1);
        expect(styles.indexOf('padding:7px;')).toBeGreaterThan(
          styles.indexOf('isolation:isolate;')
        );
      } finally {
        sheet.seal();
      }
    });
  });
});
