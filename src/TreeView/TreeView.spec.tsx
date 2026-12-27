import { renderToString } from 'react-dom/server';
import { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { renderWithTheme } from '../../test/utils';
import themes from '../common/themes';
import { cssVarTheme } from '../common/themes/css';
import { TreeView } from './TreeView';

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

  describe('SwitchBase integration', () => {
    it('renders leaf nodes as buttons with data-disabled and branch nodes as labels', () => {
      const { getByText } = renderWithTheme(
        <TreeView
          disabled
          expanded={['beverages', 'juices']}
          tree={categories}
        />
      );

      const branchLabel = getByText('Beverages').closest('.react95-switch');
      expect(branchLabel?.tagName).toBe('LABEL');
      expect(branchLabel).toHaveAttribute('data-disabled', '');

      const leafButton = getByText('Apple juice').closest('.react95-switch');
      expect(leafButton?.tagName).toBe('BUTTON');
      expect(leafButton).toHaveAttribute('data-disabled', '');
      expect(leafButton).not.toHaveAttribute('disabled');
    });

    it('injects SwitchBase rules once and lets TitleWithIcon override margin in SSR', () => {
      const sheet = new ServerStyleSheet();
      try {
        renderToString(
          sheet.collectStyles(
            <>
              <ThemeProvider theme={themes.tokyoDark}>
                <TreeView tree={categories} />
              </ThemeProvider>
              <ThemeProvider theme={cssVarTheme}>
                <TreeView tree={categories} />
              </ThemeProvider>
            </>
          )
        );

        const styles = sheet.getStyleTags();
        expect(styles).toContain(
          `--react95-material-text:${themes.tokyoDark.materialText}`
        );
        expect(styles).not.toContain(
          '--react95-material-text:var(--react95-material-text)'
        );
        expect(styles.match(/margin:8px 0;/g)).toHaveLength(1);
        expect(styles.indexOf('margin:8px 0;')).toBeLessThan(
          styles.indexOf('margin:0;')
        );
      } finally {
        sheet.seal();
      }
    });
  });
});
