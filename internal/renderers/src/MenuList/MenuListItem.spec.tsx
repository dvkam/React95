import { injectStyle } from '../../test/injectStyle';
import { renderWithTheme, theme } from '../../test/utils';
import { blockSizes } from '../common/system';
import { MenuListItem } from './MenuListItem';

import css from './MenuList.css?raw';

beforeAll(() => injectStyle(css));

const defaultSize = 'lg';
describe('<MenuListItem />', () => {
  it('renders MenuListItem', () => {
    const { getByRole } = renderWithTheme(<MenuListItem />);
    const menuListItem = getByRole('menuitem');
    expect(menuListItem).toBeInTheDocument();
    expect(menuListItem).not.toHaveAttribute('aria-disabled');
  });
  it('renders children', () => {
    const textContent = 'Hi there!';
    const { getByText } = renderWithTheme(
      <MenuListItem>
        <span>{textContent}</span>
      </MenuListItem>
    );
    expect(getByText(textContent)).toBeInTheDocument();
  });
  it('should have a default role of menuitem', () => {
    const { getByRole } = renderWithTheme(<MenuListItem />);
    const menuListItem = getByRole('menuitem');
    expect(menuListItem).toHaveAttribute('role', 'menuitem');
  });

  it('should render with custom role', () => {
    const { getByRole } = renderWithTheme(
      <MenuListItem role='option' aria-selected={false} />
    );
    const menuListItem = getByRole('option');
    expect(menuListItem).toHaveAttribute('role', 'option');
  });

  describe('prop: disabled', () => {
    it('should not trigger onClick callback', () => {
      const clickHandler = vi.fn();
      const { getByRole } = renderWithTheme(
        <MenuListItem disabled onClick={clickHandler} />
      );
      const menuListItem = getByRole('menuitem');
      menuListItem.click();
      expect(clickHandler).not.toBeCalled();
      expect(menuListItem).toHaveAttribute('aria-disabled', 'true');
    });
    it('renders with disabled styles', () => {
      const { getByRole } = renderWithTheme(<MenuListItem disabled />);
      const menuListItem = getByRole('menuitem');
      expect(menuListItem).toHaveStyle({ pointerEvents: 'none' });
      expect(menuListItem).toHaveStyle({ color: theme.materialTextDisabled });
      expect(menuListItem).toHaveStyle({
        textShadow: `1px 1px ${theme.materialTextDisabledShadow}`
      });
    });
  });
  describe('prop: onClick', () => {
    it('should be called when clicked', () => {
      const clickHandler = vi.fn();
      const { getByRole } = renderWithTheme(
        <MenuListItem onClick={clickHandler} />
      );
      const menuListItem = getByRole('menuitem');
      menuListItem.click();
      expect(clickHandler).toHaveBeenCalledTimes(1);
    });
  });
  describe('prop: square', () => {
    it('should render square MenuListItem', () => {
      const { getByRole } = renderWithTheme(<MenuListItem square />);
      const menuListItem = getByRole('menuitem');

      expect(menuListItem).toHaveStyle({ width: blockSizes[defaultSize] });
      expect(menuListItem).toHaveStyle({ height: blockSizes[defaultSize] });
    });
  });
  describe('prop: size', () => {
    it('should define MenuListItem height', () => {
      const size = 'sm';
      const { getByRole } = renderWithTheme(<MenuListItem size={size} />);
      const menuListItem = getByRole('menuitem');

      expect(menuListItem).toHaveStyle({ height: blockSizes[size] });
    });
  });
});
