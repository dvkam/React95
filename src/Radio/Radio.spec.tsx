import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { renderWithTheme } from '../../test/utils';
import themes from '../common/themes';
import { cssVarTheme } from '../common/themes/css';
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

      rerender(<Radio checked readOnly />);
      const checkbox = getByRole('radio') as HTMLInputElement;

      expect(checkbox.checked).toBe(true);
      expect(getByRole('radio')).toHaveAttribute('checked');
      expect(getByRole('presentation').firstChild).toHaveAttribute(
        'data-testid',
        'checkmarkIcon'
      );
    });

    it('should uncheck the checkbox', () => {
      const { getByRole, rerender } = renderWithTheme(
        <Radio checked readOnly />
      );
      rerender(<Radio checked={false} readOnly />);
      const checkbox = getByRole('radio') as HTMLInputElement;

      expect(checkbox.checked).toBe(false);
      expect(getByRole('radio')).not.toHaveAttribute('checked');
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
      expect(labelEl).toHaveClass('react95-switch');
      expect(labelEl).toHaveAttribute('data-disabled', '');
      expect(labelEl).not.toHaveAttribute('disabled');
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current).toHaveClass('react95-switch__input');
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
        container.querySelector('[role="menuitem"] .react95-switch')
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
      expect(radioEl).toHaveClass('react95-switch__input');
      expect(radioEl).not.toHaveAttribute('as');
    });

    it('bridges ThemeProvider tokens, skips cssVarTheme overrides, and lets styled(Radio) win in SSR', () => {
      const CustomRadio = styled(Radio)`
        margin: 24px;
        color: #ff00ff;
      `;

      const sheet = new ServerStyleSheet();
      try {
        renderToString(
          sheet.collectStyles(
            <>
              <ThemeProvider theme={themes.tokyoDark}>
                <CustomRadio label='Dark' />
              </ThemeProvider>
              <ThemeProvider theme={cssVarTheme}>
                <Radio label='CssVars' />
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
          styles.indexOf('margin:24px;')
        );
      } finally {
        sheet.seal();
      }
    });
  });
});
