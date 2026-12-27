import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import { renderWithTheme } from '../../test/utils';
import { MenuList, MenuListItem } from '../MenuList/MenuList';
import { Radio } from './Radio';

describe('<Radio />', () => {
  describe('label', () => {
    it('renders', () => {
      const labelText = 'Swag';
      const { getByLabelText } = renderWithTheme(<Radio label={labelText} />);
      expect(getByLabelText(labelText)).toBeInTheDocument();
    });
  });

  describe('prop: onChange', () => {
    it('should be called when Radio is clicked', () => {
      const handleChange = vi.fn(
        (event: React.ChangeEvent<HTMLInputElement>) => event.target.checked
      );

      const { getByRole } = renderWithTheme(
        <Radio onChange={handleChange} value='swag' />
      );

      getByRole('radio').click();

      expect(handleChange).toHaveBeenCalledTimes(1);
    });
  });

  describe('prop: disabled', () => {
    it('should disable radio', () => {
      const handleChange = vi.fn();

      const { getByRole } = renderWithTheme(<Radio disabled />);
      const checkbox = getByRole('radio');
      expect(checkbox).toHaveAttribute('disabled');

      checkbox.click();
      expect(handleChange).not.toHaveBeenCalled();
    });
    it('should be overridden by props', () => {
      const { getByRole, rerender } = renderWithTheme(<Radio disabled />);
      rerender(<Radio disabled={false} />);
      const checkbox = getByRole('radio');
      expect(checkbox).not.toHaveAttribute('disabled');
    });
  });

  describe('controlled', () => {
    it('should check the radio', () => {
      const { getByRole, rerender } = renderWithTheme(
        <Radio checked={false} readOnly />
      );

      const input = getByRole('radio', { checked: false });
      rerender(<Radio checked readOnly />);
      expect(getByRole('radio', { checked: true })).toBe(input);
      expect(getByRole('presentation').firstChild).toHaveAttribute(
        'data-testid',
        'checkmarkIcon'
      );
    });

    it('should uncheck the radio', () => {
      const { getByRole, rerender } = renderWithTheme(
        <Radio checked readOnly />
      );
      const input = getByRole('radio', { checked: true });
      rerender(<Radio checked={false} readOnly />);
      expect(getByRole('radio', { checked: false })).toBe(input);
      expect(getByRole('presentation').firstChild).toBeNull();
    });
  });

  describe('SwitchBase integration', () => {
    it('forwards ref to the radio input and sets data-disabled on the label', () => {
      const ref = createRef<HTMLInputElement>();
      const { container } = renderWithTheme(
        <Radio disabled label='Pear' ref={ref} />
      );

      const labelEl = container.querySelector('label');
      expect(labelEl).toHaveClass('kit95-switch');
      expect(labelEl).toHaveAttribute('data-disabled', '');
      expect(labelEl).not.toHaveAttribute('disabled');
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current).toHaveClass('kit95-switch__input');
    });

    it('renders inside MenuListItem with menuitem role', () => {
      const { container } = renderWithTheme(
        <MenuList>
          <MenuListItem>
            <Radio label='Menu Radio' />
          </MenuListItem>
        </MenuList>
      );

      expect(
        container.querySelector('[role="menuitem"] .kit95-switch')
      ).toBeInTheDocument();
    });

    it('mounts custom input components passed via the as prop', () => {
      const CustomInput = (
        props: React.InputHTMLAttributes<HTMLInputElement>
      ) => <input data-custom-input='true' {...props} />;
      const { getByRole } = renderWithTheme(
        <Radio as={CustomInput} label='Custom Input' />
      );

      const radioEl = getByRole('radio');
      expect(radioEl).toHaveAttribute('data-custom-input', 'true');
      expect(radioEl).toHaveClass('kit95-switch__input');
      expect(radioEl).not.toHaveAttribute('as');
    });

    it('renders the checked control and its label on the server', () => {
      const html = renderToString(
        <Radio defaultChecked label='Pear' name='fruit' />
      );
      expect(html).toContain('type="radio"');
      expect(html).toContain('checked=""');
      expect(html).toContain('Pear');
      expect(html).not.toContain('<style');
    });
  });
});
