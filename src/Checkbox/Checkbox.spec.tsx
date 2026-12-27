import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { act, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { renderWithTheme, theme } from '../../test/utils';
import themes from '../common/themes';
import { cssVarTheme, themesToCss, themeToCss } from '../common/themes/css';
import { Checkbox as RootCheckbox } from '../index';
import { MenuList, MenuListItem } from '../MenuList/MenuList';
import { CHECKBOX_CLASS_NAME, Checkbox } from './Checkbox';

const currentDir = dirname(fileURLToPath(import.meta.url));
const checkboxCss = readFileSync(
  resolve(currentDir, 'Checkbox.css'),
  'utf8'
).replaceAll('\r\n', '\n');

function injectStyle(cssText: string) {
  const styleEl = document.createElement('style');
  styleEl.textContent = cssText;
  document.head.appendChild(styleEl);
  return () => {
    styleEl.remove();
  };
}

describe('<Checkbox />', () => {
  let removeCheckboxStyle: (() => void) | undefined;

  beforeAll(() => {
    removeCheckboxStyle = injectStyle(checkboxCss);
  });

  afterAll(() => {
    removeCheckboxStyle?.();
  });

  describe('label', () => {
    it('renders', () => {
      const labelText = 'Swag';
      const { getByLabelText } = renderWithTheme(
        <Checkbox label={labelText} />
      );
      expect(getByLabelText(labelText)).toBeInTheDocument();
    });

    it('renders numeric label 0', () => {
      const { getByLabelText } = render(<Checkbox label={0} />);
      expect(getByLabelText('0')).toBeInTheDocument();
    });

    it('omits label element when label is empty', () => {
      const { container } = render(<Checkbox aria-label='Empty label' />);
      expect(
        container.querySelector(`.${CHECKBOX_CLASS_NAME}__label`)
      ).toBeNull();
    });
  });

  describe('prop: onChange', () => {
    it('should call onChange when uncontrolled', () => {
      const handleChange = vi.fn(
        (event: React.ChangeEvent<HTMLInputElement>) => event.target.checked
      );
      const { getByRole } = renderWithTheme(
        <Checkbox onChange={handleChange} />
      );

      getByRole('checkbox').click();

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.results[0]?.value).toBe(true);
    });

    it('should call onChange when controlled', () => {
      const checked = true;
      const handleChange = vi.fn(
        (event: React.ChangeEvent<HTMLInputElement>) => event.target.checked
      );

      const { getByRole } = renderWithTheme(
        <Checkbox onChange={handleChange} checked={checked} />
      );

      getByRole('checkbox').click();

      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange.mock.results[0]?.value).toBe(!checked);
    });
  });

  describe('prop: disabled', () => {
    it('should disable checkbox', () => {
      const handleChange = vi.fn();

      const { getByRole } = renderWithTheme(
        <Checkbox disabled onChange={handleChange} />
      );
      const checkbox = getByRole('checkbox');
      expect(checkbox).toHaveAttribute('disabled');
      expect(checkbox.closest('label')).toHaveAttribute('data-disabled', '');

      checkbox.click();
      expect(handleChange).not.toHaveBeenCalled();
    });

    it('should be overridden by props', () => {
      const { getByRole, rerender } = renderWithTheme(<Checkbox disabled />);
      rerender(<Checkbox disabled={false} />);
      const checkbox = getByRole('checkbox');
      expect(checkbox).not.toHaveAttribute('disabled');
      expect(checkbox.closest('label')).not.toHaveAttribute('data-disabled');
    });
  });

  describe('prop: indeterminate', () => {
    it('renders indeterminate state with DOM property and mixed aria-checked', () => {
      const { getByRole, rerender } = renderWithTheme(
        <Checkbox indeterminate />
      );
      const checkbox = getByRole('checkbox') as HTMLInputElement;

      // don't set native 'indeterminate' attribute because
      // different browsers treat it differently
      // instead we're setting 'data-indeterminate' attribute
      expect(checkbox).toHaveAttribute('data-indeterminate');
      expect(checkbox).not.toHaveAttribute('indeterminate');
      expect(checkbox.indeterminate).toBe(true);
      expect(checkbox).toHaveAttribute('aria-checked', 'mixed');
      expect(checkbox.closest('label')).toHaveAttribute(
        'data-indeterminate',
        ''
      );

      expect(getByRole('presentation').firstChild).toHaveAttribute(
        'data-testid',
        'indeterminateIcon'
      );

      rerender(<Checkbox indeterminate={false} />);
      const updatedCheckbox = getByRole('checkbox') as HTMLInputElement;
      expect(updatedCheckbox.indeterminate).toBe(false);
      expect(updatedCheckbox).not.toHaveAttribute('aria-checked');
    });

    it('replaces checked icon', () => {
      const { getByRole, rerender } = renderWithTheme(<Checkbox checked />);

      expect(getByRole('checkbox')).toHaveAttribute(
        'data-indeterminate',
        'false'
      );

      rerender(<Checkbox checked indeterminate />);

      expect(getByRole('checkbox')).toHaveAttribute(
        'data-indeterminate',
        'true'
      );
      expect(getByRole('presentation').firstChild).toHaveAttribute(
        'data-testid',
        'indeterminateIcon'
      );
    });
  });

  describe('controlled', () => {
    it('should check the checkbox', () => {
      const { getByRole, rerender } = renderWithTheme(
        <Checkbox checked={false} />
      );

      rerender(<Checkbox checked />);
      const checkbox = getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.checked).toBe(true);
      expect(getByRole('checkbox')).toHaveAttribute('checked');
      expect(getByRole('presentation').firstChild).toHaveAttribute(
        'data-testid',
        'checkmarkIcon'
      );
    });

    it('should uncheck the checkbox', () => {
      const { getByRole, rerender } = renderWithTheme(<Checkbox checked />);
      rerender(<Checkbox checked={false} />);
      const checkbox = getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.checked).toBe(false);
      expect(getByRole('checkbox')).not.toHaveAttribute('checked');
      expect(getByRole('presentation').firstChild).toBeNull();
    });
  });

  describe('uncontrolled', () => {
    it('can change checked state uncontrolled starting from defaultChecked', () => {
      const { getByRole } = renderWithTheme(<Checkbox defaultChecked />);
      const checkbox = getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.checked).toBe(true);

      checkbox.click();

      expect(checkbox.checked).toBe(false);

      checkbox.click();

      expect(checkbox.checked).toBe(true);
    });

    it('uses phrasing content only inside label (no nested div)', () => {
      const { getByRole } = render(<Checkbox label='Valid HTML' />);
      const label = getByRole('checkbox').closest('label') as HTMLElement;
      expect(label.querySelector('div')).toBeNull();
      expect(getByRole('presentation').tagName).toBe('SPAN');
    });

    it('syncs visual checkmark and checked state across native form reset and canceled reset', async () => {
      const onReset = vi.fn();
      const { getByRole, queryByTestId, container } = render(
        <form onReset={onReset}>
          <Checkbox name='off' label='Initially off' />
          <Checkbox name='on' label='Initially on' defaultChecked />
          <Checkbox name='ctrl' label='Controlled on' checked readOnly />
          <Checkbox name='indet' label='Indeterminate' indeterminate />
        </form>
      );

      const form = container.querySelector('form') as HTMLFormElement;
      const offInput = getByRole('checkbox', {
        name: 'Initially off'
      }) as HTMLInputElement;
      const onInput = getByRole('checkbox', {
        name: 'Initially on'
      }) as HTMLInputElement;
      const ctrlInput = getByRole('checkbox', {
        name: 'Controlled on'
      }) as HTMLInputElement;
      const indetInput = getByRole('checkbox', {
        name: 'Indeterminate'
      }) as HTMLInputElement;

      fireEvent.click(offInput);
      fireEvent.click(onInput);
      expect(offInput.checked).toBe(true);
      expect(onInput.checked).toBe(false);

      // Canceled reset should keep toggled state
      const cancelReset = (e: Event) => e.preventDefault();
      form.addEventListener('reset', cancelReset);
      await act(async () => {
        fireEvent.reset(form);
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
      });
      form.removeEventListener('reset', cancelReset);

      expect(offInput.checked).toBe(true);
      expect(onInput.checked).toBe(false);

      // Real reset should restore both directions, keep controlled checked, and preserve indeterminate
      await act(async () => {
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
      });

      expect(offInput.checked).toBe(false);
      expect(onInput.checked).toBe(true);
      expect(ctrlInput.checked).toBe(true);
      expect(indetInput.indeterminate).toBe(true);
      expect(
        offInput
          .closest('label')
          ?.querySelector('[data-testid="checkmarkIcon"]')
      ).toBeNull();
      expect(
        onInput.closest('label')?.querySelector('[data-testid="checkmarkIcon"]')
      ).not.toBeNull();
      expect(queryByTestId('indeterminateIcon')).not.toBeNull();
    });
  });

  describe('variants and consumer styling', () => {
    it('applies default and flat variant styles', () => {
      const { getByRole, rerender } = render(<Checkbox label='Default' />);
      const root = getByRole('checkbox').closest('label');
      const box = getByRole('presentation');

      expect(root).toHaveClass(CHECKBOX_CLASS_NAME);
      expect(root).toHaveAttribute('data-variant', 'default');
      expect(getComputedStyle(box).width).toBe('20px');
      expect(getComputedStyle(box).height).toBe('20px');

      rerender(<Checkbox variant='flat' label='Flat' />);

      expect(root).toHaveAttribute('data-variant', 'flat');
      expect(getComputedStyle(box).width).toBe('16px');
      expect(getComputedStyle(box).height).toBe('16px');
    });

    it('merges custom className, inline style, and styled(Checkbox) wrappers', () => {
      const WrappedCheckbox = styled(Checkbox)`
        margin-top: 16px;
      `;

      const { getByRole } = renderWithTheme(
        <WrappedCheckbox
          className='custom-checkbox'
          style={{ marginLeft: '12px' }}
          label='Styled'
        />
      );
      const root = getByRole('checkbox').closest('label');

      expect(root).toHaveClass(CHECKBOX_CLASS_NAME, 'custom-checkbox');
      expect(root).toHaveStyle({ marginLeft: '12px' });
      expect(getComputedStyle(root as HTMLElement).marginTop).toBe('16px');
    });
  });

  describe('refs', () => {
    it('forwards object refs to the input element', () => {
      const ref = createRef<HTMLInputElement>();
      const { getByRole } = render(<Checkbox ref={ref} label='Focus me' />);
      const input = getByRole('checkbox');

      expect(ref.current).toBe(input);
      ref.current?.focus();
      expect(document.activeElement).toBe(input);
    });

    it('forwards callback refs on mount and unmount', () => {
      const refCalls: Array<HTMLInputElement | null> = [];
      const refCallback = (node: HTMLInputElement | null) => {
        refCalls.push(node);
      };
      const { getByRole, unmount } = render(
        <Checkbox ref={refCallback} label='Callback ref' />
      );
      const input = getByRole('checkbox');

      expect(refCalls).toEqual([input]);

      unmount();
      expect(refCalls).toEqual([input, null]);
    });
  });

  describe('keyboard and label interaction', () => {
    it('receives focus and dispatches keydown and keyup events', () => {
      const onKeyDown = vi.fn();
      const onKeyUp = vi.fn();
      const { getByRole } = render(
        <Checkbox label='Keyboard' onKeyDown={onKeyDown} onKeyUp={onKeyUp} />
      );
      const input = getByRole('checkbox');

      input.focus();
      expect(document.activeElement).toBe(input);

      fireEvent.keyDown(input, { key: ' ', code: 'Space' });
      fireEvent.keyUp(input, { key: ' ', code: 'Space' });

      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onKeyUp).toHaveBeenCalledTimes(1);
    });

    it('toggles when clicking the label text', () => {
      const onChange = vi.fn(
        (event: React.ChangeEvent<HTMLInputElement>) => event.target.checked
      );
      const { getByText, getByRole } = render(
        <Checkbox label='Toggle me' onChange={onChange} />
      );

      fireEvent.click(getByText('Toggle me'));

      expect(onChange).toHaveBeenCalledTimes(1);
      expect((getByRole('checkbox') as HTMLInputElement).checked).toBe(true);
    });
  });

  describe('themes and plain HTML stylesheet', () => {
    it('works with CSS custom property themes and plain HTML markup', () => {
      const removeThemes = injectStyle(themesToCss(themes));
      try {
        const { container, getByRole } = render(
          <div data-react95-theme='tokyoDark'>
            <Checkbox label='React checkbox' defaultChecked />
            <label className='react95-checkbox' data-variant='flat'>
              <input
                type='checkbox'
                className='react95-checkbox__input'
                defaultChecked
              />
              <span className='react95-checkbox__box' role='presentation' />
              <span className='react95-checkbox__label'>Plain HTML</span>
            </label>
          </div>
        );

        const reactInput = getByRole('checkbox', { name: 'React checkbox' });
        const htmlInput = getByRole('checkbox', { name: 'Plain HTML' });
        const htmlBox = htmlInput.nextElementSibling as HTMLElement;

        expect(reactInput.closest('label')).toHaveClass(CHECKBOX_CLASS_NAME);
        expect(htmlInput).toBeChecked();
        expect(getComputedStyle(htmlBox).width).toBe('16px');
        expect(container.firstElementChild).toHaveAttribute(
          'data-react95-theme',
          'tokyoDark'
        );
      } finally {
        removeThemes();
      }
    });

    it('uses CSS custom properties and preserves dark and high-contrast theme tokens', () => {
      expect(checkboxCss).toContain('--react95-checkbox-mark-color');
      expect(checkboxCss).not.toContain(':empty::after');
      expect(checkboxCss).toContain(
        ':not(\n    :has(.react95-checkbox__checkmark, .react95-checkbox__indeterminate)\n  )::after'
      );
      expect(checkboxCss).toContain('var(--react95-checkmark, #0a0a0a)');
      expect(checkboxCss).toContain(
        'var(--react95-checkmark-disabled, #848584)'
      );
      expect(themes.highContrast.checkmark).toBe('#ffffff');
      expect(themes.highContrast.canvas).toBe('#353535');
      expect(themes.violetDark.checkmark).toBe('#000000');
      expect(themes.matrix.materialText).toBe('#35FF69');
      expect(themes.stormClouds.checkmark).toBe('rgb(255, 255, 255)');
      expect(themes.tokyoDark.checkmark).toBe('#F4F4ED');
      expect(themeToCss(themes.original)).toContain(
        '--react95-checkmark: #0a0a0a;'
      );
    });

    it('renders inside styled-components ThemeProvider with object and cssVarTheme', () => {
      const { getByRole, rerender } = render(
        <ThemeProvider theme={theme}>
          <Checkbox label='Themed' />
        </ThemeProvider>
      );

      expect(
        getByRole('checkbox', { name: 'Themed' }).closest('label')
      ).toHaveClass(CHECKBOX_CLASS_NAME);

      rerender(
        <ThemeProvider theme={cssVarTheme}>
          <Checkbox label='Themed' />
        </ThemeProvider>
      );

      expect(
        getByRole('checkbox', { name: 'Themed' }).closest('label')
      ).toHaveClass(CHECKBOX_CLASS_NAME);
    });
  });

  describe('SSR', () => {
    it('renders deterministic markup with renderToString and renderToStaticMarkup', () => {
      const element = (
        <Checkbox
          variant='flat'
          label='Accept terms'
          checked
          disabled
          readOnly
        />
      );

      const ssrHtml = renderToString(element);
      const staticHtml = renderToStaticMarkup(element);

      expect(ssrHtml).toContain(`class="${CHECKBOX_CLASS_NAME}"`);
      expect(ssrHtml).toContain('data-variant="flat"');
      expect(ssrHtml).toContain('data-disabled=""');
      expect(ssrHtml).toContain('type="checkbox"');
      expect(ssrHtml).toContain('data-testid="checkmarkIcon"');
      expect(staticHtml).toContain('>Accept terms</span></label>');
    });
  });

  describe('components that contain Checkbox', () => {
    it('removes vertical margin inside MenuListItem', () => {
      const { getByRole } = renderWithTheme(
        <MenuList>
          <MenuListItem>
            <Checkbox label='Show toolbar' />
          </MenuListItem>
        </MenuList>
      );
      const label = getByRole('checkbox', { name: 'Show toolbar' }).closest(
        'label'
      ) as HTMLElement;

      expect(label).toHaveClass(CHECKBOX_CLASS_NAME);
      expect(getComputedStyle(label).marginTop).toBe('0px');
      expect(getComputedStyle(label).height).toBe('100%');
    });
  });
});

describe('root Checkbox compatibility export', () => {
  it('injects Checkbox styles and applies ThemeProvider tokens without manual CSS imports', () => {
    const { getByRole } = render(
      <ThemeProvider theme={themes.tokyoDark}>
        <MenuList>
          <MenuListItem>
            <RootCheckbox label='Root themed' defaultChecked />
          </MenuListItem>
        </MenuList>
      </ThemeProvider>
    );

    const input = getByRole('checkbox', { name: 'Root themed' });
    const label = input.closest('label') as HTMLElement;
    const box = getByRole('presentation');

    expect(label).toHaveClass(CHECKBOX_CLASS_NAME);
    expect(getComputedStyle(label).marginTop).toBe('0px');
    expect(getComputedStyle(box).width).toBe('20px');
    expect(
      getComputedStyle(label).getPropertyValue('--react95-checkmark').trim()
    ).toBe(themes.tokyoDark.checkmark);
    expect(
      getComputedStyle(label).getPropertyValue('--react95-canvas').trim()
    ).toBe(themes.tokyoDark.canvas);
  });

  it('skips self-referential cssVarTheme vars (including fallbacks) while preserving overrides and cross-token refs', () => {
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <ThemeProvider
            theme={{
              ...cssVarTheme,
              checkmark: 'var(--react95-checkmark, #00ff00)',
              checkmarkDisabled: 'var(--react95-material-text, #00ff00)',
              canvas: 'var(--react95-material)',
              flatDark: '#ff00ff'
            }}
          >
            <RootCheckbox label='CSS var theme' checked readOnly />
          </ThemeProvider>
        )
      );
      const styleTags = sheet.getStyleTags();
      expect(html).not.toContain('<style');
      expect(styleTags).toContain('.react95-checkbox__box');
      expect(styleTags).not.toContain(
        '--react95-material:var(--react95-material)'
      );
      expect(styleTags).not.toContain(
        '--react95-checkmark:var(--react95-checkmark'
      );
      expect(styleTags).toContain(
        '--react95-checkmark-disabled:var(--react95-material-text,#00ff00);'
      );
      expect(styleTags).toContain('--react95-canvas:var(--react95-material);');
      expect(styleTags).toContain('--react95-flat-dark:#ff00ff;');
    } finally {
      sheet.seal();
    }
  });

  it('emits shared Checkbox styles once in ServerStyleSheet before styled(Checkbox) overrides', () => {
    const CustomCheckbox = styled(RootCheckbox)`
      color: rgb(220, 20, 60);
      margin: 24px 0px;
      cursor: crosshair;
    `;
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <>
            <ThemeProvider theme={themes.original}>
              <CustomCheckbox label='SSR custom' checked readOnly />
            </ThemeProvider>
            <ThemeProvider theme={themes.highContrast}>
              <RootCheckbox label='SSR themed' checked readOnly />
            </ThemeProvider>
          </>
        )
      );
      const styleTags = sheet.getStyleTags();
      expect(html).toContain(CHECKBOX_CLASS_NAME);
      expect(html).not.toContain('<style');
      expect((styleTags.match(/margin:8px 0;/g) ?? []).length).toBe(1);
      expect(styleTags).toContain('--react95-canvas:#353535;');
      expect(styleTags).toContain('--react95-checkmark:#ffffff;');
      expect(styleTags).toContain('color:rgb(220,20,60);');
      expect(styleTags.indexOf('margin:8px 0;')).toBeLessThan(
        styleTags.indexOf('margin:24px 0px;')
      );
      expect(
        styleTags.indexOf('color:var(--react95-material-text,#0a0a0a);')
      ).toBeLessThan(styleTags.indexOf('color:rgb(220,20,60);'));
    } finally {
      sheet.seal();
    }
  });

  it('applies styled(Checkbox) overrides on root compat export before hydration', () => {
    const CustomCheckbox = styled(RootCheckbox)`
      color: rgb(220, 20, 60);
      margin: 24px 0px;
      cursor: crosshair;
    `;
    const CustomDisabledCheckbox = styled(RootCheckbox)`
      color: rgb(0, 128, 0);
      margin: 16px 0px;
      cursor: not-allowed;
    `;

    const { getByRole, getByText } = render(
      <ThemeProvider theme={themes.original}>
        <CustomCheckbox label='Custom root' checked readOnly />
        <RootCheckbox label='Default disabled' disabled />
        <CustomDisabledCheckbox label='Custom disabled' disabled />
      </ThemeProvider>
    );

    const customLabel = getByRole('checkbox', { name: 'Custom root' }).closest(
      'label'
    ) as HTMLElement;
    const defaultDisabledLabel = getByRole('checkbox', {
      name: 'Default disabled'
    }).closest('label') as HTMLElement;
    const defaultDisabledText = getByText('Default disabled');
    const disabledLabel = getByRole('checkbox', {
      name: 'Custom disabled'
    }).closest('label') as HTMLElement;
    const disabledText = getByText('Custom disabled');

    expect(getComputedStyle(customLabel).color).toBe('rgb(220, 20, 60)');
    expect(getComputedStyle(customLabel).marginTop).toBe('24px');
    expect(getComputedStyle(customLabel).cursor).toBe('crosshair');
    expect(getComputedStyle(defaultDisabledLabel).color).toBe(
      'rgb(132, 133, 132)'
    );
    expect(
      getComputedStyle(defaultDisabledText).getPropertyValue(
        '-webkit-text-fill-color'
      )
    ).toBe('rgb(132, 133, 132)');
    expect(getComputedStyle(disabledLabel).color).toBe('rgb(0, 128, 0)');
    expect(getComputedStyle(disabledLabel).marginTop).toBe('16px');
    expect(getComputedStyle(disabledLabel).cursor).toBe('not-allowed');
    expect(
      getComputedStyle(disabledText).getPropertyValue('-webkit-text-fill-color')
    ).toBe('rgb(0, 128, 0)');
  });
});

describe('Checkbox React 19 ref cleanup', () => {
  it.each([
    { name: 'standalone Checkbox', Component: Checkbox, withTheme: false },
    { name: 'root Checkbox', Component: RootCheckbox, withTheme: true }
  ])(
    'runs callback ref cleanups on replacement and unmount for $name',
    ({ Component, withTheme }) => {
      const cleanupFirst = vi.fn();
      const cleanupSecond = vi.fn();
      const firstCallback = vi.fn((_: HTMLInputElement | null) => {
        return cleanupFirst;
      });
      const secondCallback = vi.fn((_: HTMLInputElement | null) => {
        return cleanupSecond;
      });

      const wrap = (element: React.ReactElement) =>
        withTheme ? (
          <ThemeProvider theme={theme}>{element}</ThemeProvider>
        ) : (
          element
        );

      const { getByRole, rerender, unmount } = render(
        wrap(<Component label='Ref cleanup' ref={firstCallback} />)
      );
      const input = getByRole('checkbox');

      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(firstCallback).toHaveBeenCalledWith(input);
      expect(cleanupFirst).not.toHaveBeenCalled();

      rerender(wrap(<Component label='Ref cleanup' ref={secondCallback} />));

      expect(cleanupFirst).toHaveBeenCalledTimes(1);
      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledWith(input);
      expect(cleanupSecond).not.toHaveBeenCalled();

      unmount();

      expect(cleanupFirst).toHaveBeenCalledTimes(1);
      expect(cleanupSecond).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(1);
    }
  );

  it('clears object refs and calls legacy callback refs with null on replacement and unmount', () => {
    const objectRef = createRef<HTMLInputElement>();
    const legacyCallback = vi.fn((_: HTMLInputElement | null) => {
      return undefined;
    });

    const { getByRole, rerender, unmount } = render(
      <Checkbox label='Legacy refs' ref={objectRef} />
    );
    const input = getByRole('checkbox');
    expect(objectRef.current).toBe(input);

    rerender(<Checkbox label='Legacy refs' ref={legacyCallback} />);
    expect(objectRef.current).toBeNull();
    expect(legacyCallback).toHaveBeenCalledTimes(1);
    expect(legacyCallback).toHaveBeenCalledWith(input);

    unmount();
    expect(legacyCallback).toHaveBeenCalledTimes(2);
    expect(legacyCallback).toHaveBeenLastCalledWith(null);
  });
});
