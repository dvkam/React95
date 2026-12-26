import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import React, { createRef, useState } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { fireEvent, render } from '@testing-library/react';
import styled, { ThemeProvider } from 'styled-components';

import { renderWithTheme } from '../../test/utils';
import { Checkbox } from '../Checkbox/Checkbox';
import themes from '../common/themes';
import { cssVarTheme, themeToCss, themesToCss } from '../common/themes/css';
import { Fieldset } from '../legacy/Fieldset';

import {
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox
} from './GroupBox';

const currentDir = dirname(fileURLToPath(import.meta.url));
const groupBoxCss = readFileSync(resolve(currentDir, 'GroupBox.css'), 'utf8');

const injectStyle = (cssText: string) => {
  const styleEl = document.createElement('style');
  styleEl.textContent = cssText;
  document.head.appendChild(styleEl);
  return () => {
    styleEl.remove();
  };
};

describe('<GroupBox />', () => {
  let removeGroupBoxStyle: (() => void) | undefined;

  beforeAll(() => {
    removeGroupBoxStyle = injectStyle(groupBoxCss);
  });

  afterAll(() => {
    removeGroupBoxStyle?.();
  });

  it('renders a native fieldset with default attributes and legacy Fieldset alias', () => {
    const { container } = render(<GroupBox />);
    const groupBox = container.firstChild as HTMLFieldSetElement;

    expect(groupBox).toBeInTheDocument();
    expect(groupBox.tagName).toBe('FIELDSET');
    expect(groupBox).toHaveClass(GROUP_BOX_CLASS_NAME);
    expect(groupBox).toHaveAttribute('data-variant', 'default');
    expect(groupBox).toHaveAttribute('aria-disabled', 'false');
    expect(groupBox).not.toHaveAttribute('data-disabled');
    expect(groupBox).not.toHaveAttribute('disabled');
    expect(Fieldset).toBe(GroupBox);
  });

  it('renders children', () => {
    const textContent = 'Hi there!';
    const { getByText } = render(
      <GroupBox>
        <span>{textContent}</span>
      </GroupBox>
    );
    expect(getByText(textContent)).toBeInTheDocument();
  });

  describe('prop: label', () => {
    it('renders accessible legend with class name', () => {
      const labelText = 'Name:';
      const { getByRole } = render(<GroupBox label={labelText} />);
      const groupBox = getByRole('group', { name: labelText });
      const legend = groupBox.querySelector('legend');

      expect(legend).not.toBeNull();
      expect(legend).toHaveClass(GROUP_BOX_LEGEND_CLASS_NAME);
      expect(legend?.textContent).toBe(labelText);
    });

    it('renders numeric 0 as a legend', () => {
      const { container } = render(<GroupBox label={0} />);
      const legend = container.querySelector('legend');

      expect(legend).not.toBeNull();
      expect(legend?.textContent).toBe('0');
    });

    it('does not render legend when label is omitted or empty', () => {
      const { container, rerender } = render(<GroupBox />);
      expect(container.querySelector('legend')).not.toBeInTheDocument();

      rerender(<GroupBox label='' />);
      expect(container.querySelector('legend')).not.toBeInTheDocument();

      rerender(<GroupBox label={false} />);
      expect(container.querySelector('legend')).not.toBeInTheDocument();
    });
  });

  describe('prop: variant', () => {
    it('switches between default and flat variants', () => {
      const { container, rerender } = render(<GroupBox label='Default' />);
      const groupBox = container.firstChild as HTMLFieldSetElement;
      const legend = groupBox.querySelector('legend') as HTMLLegendElement;

      expect(groupBox).toHaveAttribute('data-variant', 'default');
      expect(getComputedStyle(groupBox).borderWidth).toBe('2px');
      expect(getComputedStyle(groupBox).boxShadow).not.toBe('none');
      expect(getComputedStyle(legend).position).toBe('absolute');

      rerender(<GroupBox variant='flat' label='Flat' />);
      expect(groupBox).toHaveAttribute('data-variant', 'flat');
      expect(getComputedStyle(groupBox).boxShadow).toBe('none');
    });
  });

  describe('prop: disabled and accessible interactions', () => {
    it('applies disabled attributes and CSS rules without disabling legend controls', () => {
      const { container } = render(<GroupBox label='Disabled' disabled />);
      const groupBox = container.firstChild as HTMLFieldSetElement;

      expect(groupBox).toHaveAttribute('aria-disabled', 'true');
      expect(groupBox).toHaveAttribute('data-disabled', '');
      expect(groupBoxCss).toContain('--react95-material-text-disabled');
      expect(groupBoxCss).toContain('--react95-material-text-disabled-shadow');
    });

    it('supports interactive Checkbox in legend to toggle disabled state', () => {
      function ToggleGroupBox() {
        const [disabled, setDisabled] = useState(true);
        return (
          <GroupBox
            disabled={disabled}
            label={
              <Checkbox
                label='Enable'
                checked={!disabled}
                onChange={() => setDisabled(prev => !prev)}
              />
            }
          >
            <span>Content</span>
          </GroupBox>
        );
      }

      const { container, getByRole } = renderWithTheme(<ToggleGroupBox />);
      const groupBox = container.querySelector(
        `.${GROUP_BOX_CLASS_NAME}`
      ) as HTMLFieldSetElement;
      const checkbox = getByRole('checkbox', { name: 'Enable' });

      expect(groupBox).toHaveAttribute('aria-disabled', 'true');
      expect(groupBox).toHaveAttribute('data-disabled', '');

      fireEvent.click(checkbox);
      expect(groupBox).toHaveAttribute('aria-disabled', 'false');
      expect(groupBox).not.toHaveAttribute('data-disabled');

      fireEvent.click(checkbox);
      expect(groupBox).toHaveAttribute('aria-disabled', 'true');
      expect(groupBox).toHaveAttribute('data-disabled', '');
    });
  });

  describe('refs, polymorphic rendering, and consumer styling', () => {
    it('forwards object and callback refs to the underlying element', () => {
      const objectRef = createRef<HTMLFieldSetElement>();
      const callbackRef = vi.fn();

      const { container, rerender } = render(
        <GroupBox ref={objectRef} label='Ref' />
      );
      expect(objectRef.current).toBe(container.firstChild);
      expect(objectRef.current?.tagName).toBe('FIELDSET');

      rerender(<GroupBox ref={callbackRef} label='Ref' />);
      expect(callbackRef).toHaveBeenCalledWith(container.firstChild);
    });

    it('supports polymorphic rendering via the as prop', () => {
      const CustomRoot = React.forwardRef<
        HTMLDivElement,
        React.HTMLAttributes<HTMLDivElement>
      >((props, ref) => <div data-custom='yes' ref={ref} {...props} />);
      CustomRoot.displayName = 'CustomRoot';

      const { container, rerender } = render(
        <GroupBox as='section' label='Section' />
      );
      expect((container.firstChild as HTMLElement).tagName).toBe('SECTION');
      expect(container.firstChild).toHaveClass(GROUP_BOX_CLASS_NAME);

      rerender(<GroupBox as={CustomRoot} label='Custom' />);
      const customEl = container.firstChild as HTMLElement;
      expect(customEl.tagName).toBe('DIV');
      expect(customEl).toHaveAttribute('data-custom', 'yes');
      expect(customEl).toHaveClass(GROUP_BOX_CLASS_NAME);
    });

    it('merges className, inline style, and styled(GroupBox) overrides', () => {
      const CustomGroupBox = styled(GroupBox)`
        margin-top: 24px;
        padding: 20px;
      `;

      const { container } = renderWithTheme(
        <CustomGroupBox
          className='consumer-box'
          style={{ width: '320px' }}
          label='Styled'
        >
          Body
        </CustomGroupBox>
      );
      const groupBox = container.firstChild as HTMLFieldSetElement;

      expect(groupBox).toHaveClass(GROUP_BOX_CLASS_NAME, 'consumer-box');
      expect(groupBox).toHaveStyle({ width: '320px' });
      expect(getComputedStyle(groupBox).marginTop).toBe('24px');
      expect(getComputedStyle(groupBox).padding).toBe('20px');
    });
  });

  describe('CSS themes and plain HTML', () => {
    it('applies --react95-* theme tokens across light, dark, and high-contrast themes', () => {
      const removeThemes = injectStyle(themesToCss(themes));
      try {
        const { container } = render(
          <div>
            {(
              [
                'original',
                'highContrast',
                'tokyoDark',
                'violetDark',
                'matrix',
                'stormClouds'
              ] as const
            ).map(themeName => (
              <div key={themeName} data-react95-theme={themeName}>
                <GroupBox label={themeName}>Content</GroupBox>
                <GroupBox variant='flat' label={`${themeName} flat`} disabled>
                  Disabled flat
                </GroupBox>
              </div>
            ))}
          </div>
        );

        const themedScopes = container.querySelectorAll('[data-react95-theme]');
        expect(themedScopes).toHaveLength(6);
        themedScopes.forEach(scope => {
          const boxes = scope.querySelectorAll(`.${GROUP_BOX_CLASS_NAME}`);
          expect(boxes).toHaveLength(2);
          expect(boxes[0]).toHaveAttribute('data-variant', 'default');
          expect(boxes[1]).toHaveAttribute('data-variant', 'flat');
          expect(boxes[1]).toHaveAttribute('data-disabled', '');
        });
      } finally {
        removeThemes();
      }
    });

    it('works inside ThemeProvider with cssVarTheme', () => {
      const removeTheme = injectStyle(themeToCss(themes.tokyoDark));
      try {
        const { getByRole } = render(
          <ThemeProvider theme={cssVarTheme}>
            <GroupBox label='Themed'>Content</GroupBox>
          </ThemeProvider>
        );
        expect(getByRole('group', { name: 'Themed' })).toHaveClass(
          GROUP_BOX_CLASS_NAME
        );
      } finally {
        removeTheme();
      }
    });

    it('styles plain HTML fieldset and legend without React or legend class', () => {
      const { container } = render(
        <div
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: `
              <fieldset class="react95-groupbox">
                <legend>Plain default</legend>
                <p>Body</p>
              </fieldset>
              <fieldset class="react95-groupbox" data-variant="flat" disabled>
                <legend>Plain flat disabled</legend>
                <p>Disabled body</p>
              </fieldset>
            `
          }}
        />
      );

      const fieldsets = Array.from(container.querySelectorAll('fieldset'));
      expect(fieldsets).toHaveLength(2);
      const [firstFieldset, secondFieldset] = fieldsets;
      expect(firstFieldset).toBeDefined();
      expect(secondFieldset).toBeDefined();
      if (!firstFieldset || !secondFieldset) {
        return;
      }

      expect(getComputedStyle(firstFieldset).position).toBe('relative');
      expect(getComputedStyle(firstFieldset).padding).toBe('16px');
      const firstLegend = firstFieldset.querySelector('legend');
      expect(firstLegend).not.toBeNull();
      expect(getComputedStyle(firstLegend as HTMLLegendElement).position).toBe(
        'absolute'
      );
      expect(getComputedStyle(secondFieldset).boxShadow).toBe('none');
      expect(secondFieldset).toBeDisabled();
    });
  });

  describe('SSR', () => {
    it('renders deterministic markup with renderToString and renderToStaticMarkup without ThemeProvider', () => {
      const element = (
        <GroupBox variant='flat' label='Settings' disabled>
          <span>Body</span>
        </GroupBox>
      );

      const ssrHtml = renderToString(element);
      const staticHtml = renderToStaticMarkup(element);

      expect(ssrHtml).toContain(`class="${GROUP_BOX_CLASS_NAME}"`);
      expect(ssrHtml).toContain(`class="${GROUP_BOX_LEGEND_CLASS_NAME}"`);
      expect(ssrHtml).toContain('data-variant="flat"');
      expect(ssrHtml).toContain('data-disabled=""');
      expect(ssrHtml).toContain('aria-disabled="true"');
      expect(staticHtml).toContain(
        `<legend class="${GROUP_BOX_LEGEND_CLASS_NAME}">Settings</legend>`
      );
      expect(staticHtml).toContain('<span>Body</span>');
    });
  });
});
