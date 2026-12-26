import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRef, forwardRef, useState, type HTMLAttributes } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { fireEvent, render } from '@testing-library/react';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { renderWithTheme } from '../../test/utils';
import { Checkbox } from '../Checkbox/Checkbox';
import { TextInput } from '../TextInput/TextInput';
import themes from '../common/themes';
import { cssVarTheme, themeToCss, themesToCss } from '../common/themes/css';
import { Fieldset } from '../legacy/Fieldset';

import {
  GROUP_BOX_CLASS_NAME,
  GROUP_BOX_LEGEND_CLASS_NAME,
  GroupBox
} from './GroupBox';
import { GroupBox as StandaloneGroupBox } from './GroupBox.standalone';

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

describe('<GroupBox /> (root entry without GroupBox.css)', () => {
  it('renders styled GroupBox without importing GroupBox.css or ThemeProvider', () => {
    const { container } = render(<GroupBox label='Root'>Body</GroupBox>);
    const groupBox = container.firstChild as HTMLFieldSetElement;
    const legend = groupBox.querySelector('legend') as HTMLLegendElement;

    expect(groupBox.tagName).toBe('FIELDSET');
    expect(groupBox).toHaveClass(GROUP_BOX_CLASS_NAME);
    expect(getComputedStyle(groupBox).position).toBe('relative');
    expect(getComputedStyle(groupBox).padding).toBe('16px');
    expect(getComputedStyle(groupBox).borderWidth).toBe('2px');
    expect(getComputedStyle(legend).position).toBe('absolute');
    expect(Fieldset).toBe(GroupBox);
  });

  it('applies ThemeProvider dark mode tokens without CSS theme imports', () => {
    const { container, rerender } = render(
      <ThemeProvider theme={themes.tokyoDark}>
        <GroupBox label='Dark'>Content</GroupBox>
      </ThemeProvider>
    );
    const groupBox = container.firstChild as HTMLFieldSetElement;

    expect(groupBox).toHaveStyleRule(
      '--react95-material',
      themes.tokyoDark.material
    );
    expect(groupBox).toHaveStyleRule(
      '--react95-material-text',
      themes.tokyoDark.materialText
    );
    expect(groupBox).toHaveStyleRule(
      '--react95-border-lightest',
      themes.tokyoDark.borderLightest
    );
    expect(groupBox).toHaveStyleRule(
      '--react95-border-dark',
      themes.tokyoDark.borderDark
    );

    rerender(
      <ThemeProvider theme={themes.highContrast}>
        <GroupBox variant='flat' label='High contrast' disabled>
          Disabled flat
        </GroupBox>
      </ThemeProvider>
    );
    expect(groupBox).toHaveStyleRule(
      '--react95-canvas',
      themes.highContrast.canvas
    );
    expect(groupBox).toHaveStyleRule(
      '--react95-material-text-disabled',
      themes.highContrast.materialTextDisabled
    );
  });

  it('preserves explicit aria-disabled when disabled prop is omitted without natively disabling descendants', () => {
    const { container, getByRole } = renderWithTheme(
      <form>
        <GroupBox aria-disabled='true' label='Explicit disabled'>
          <input name='username' defaultValue='alice' />
          <button type='submit'>Save</button>
        </GroupBox>
      </form>
    );
    const form = container.querySelector('form') as HTMLFormElement;
    const groupBox = form.querySelector('fieldset') as HTMLFieldSetElement;
    const input = form.querySelector('input') as HTMLInputElement;
    const button = getByRole('button', { name: 'Save' }) as HTMLButtonElement;

    expect(groupBox).toHaveAttribute('aria-disabled', 'true');
    expect(groupBox).not.toHaveAttribute('disabled');
    expect(groupBox.disabled).toBe(false);
    expect(groupBox).not.toHaveAttribute('data-disabled');
    expect(input).not.toBeDisabled();
    expect(button).not.toBeDisabled();
    expect(new FormData(form).get('username')).toBe('alice');
  });

  it('supports variable-backed custom themes including shared-prefix var() overrides', () => {
    const customTheme = {
      ...themes.tokyoDark,
      material: 'var(--react95-material-dark)',
      borderDark: 'var(--react95-border-darkest)',
      canvas: 'var(--app-surface)'
    };
    const { container } = render(
      <ThemeProvider theme={customTheme}>
        <GroupBox label='Custom var theme'>Content</GroupBox>
      </ThemeProvider>
    );
    const groupBox = container.firstChild as HTMLFieldSetElement;

    expect(groupBox).toHaveStyleRule(
      '--react95-material',
      'var(--react95-material-dark)'
    );
    expect(groupBox).toHaveStyleRule(
      '--react95-border-dark',
      'var(--react95-border-darkest)'
    );
    expect(groupBox).toHaveStyleRule('--react95-canvas', 'var(--app-surface)');
    expect(groupBox).toHaveStyleRule(
      '--react95-material-text',
      themes.tokyoDark.materialText
    );
  });

  it('avoids custom property cycles for cssVarTheme while allowing overrides', () => {
    const { container, rerender } = render(
      <ThemeProvider theme={cssVarTheme}>
        <GroupBox label='CSS vars'>Content</GroupBox>
      </ThemeProvider>
    );
    const groupBox = container.firstChild as HTMLFieldSetElement;

    expect(groupBox).not.toHaveStyleRule(
      '--react95-material',
      'var(--react95-material)'
    );

    rerender(
      <ThemeProvider theme={{ ...cssVarTheme, material: '#123456' }}>
        <GroupBox label='CSS vars override'>Content</GroupBox>
      </ThemeProvider>
    );
    expect(groupBox).toHaveStyleRule('--react95-material', '#123456');
    expect(groupBox).not.toHaveStyleRule(
      '--react95-border-dark',
      'var(--react95-border-dark)'
    );
  });

  it('emits shared base GroupBox styles once across multiple ThemeProvider themes', () => {
    const sheet = new ServerStyleSheet();
    try {
      renderToString(
        sheet.collectStyles(
          <div>
            <ThemeProvider theme={themes.original}>
              <GroupBox label='Original'>One</GroupBox>
            </ThemeProvider>
            <ThemeProvider theme={themes.tokyoDark}>
              <GroupBox label='Tokyo Dark'>Two</GroupBox>
            </ThemeProvider>
            <ThemeProvider theme={themes.highContrast}>
              <GroupBox label='High Contrast'>Three</GroupBox>
            </ThemeProvider>
          </div>
        )
      );
      const styleTags = sheet.getStyleTags();
      const baseRuleMatches = styleTags.match(/margin-top:\s*8px/g);

      expect(baseRuleMatches).toHaveLength(1);
      expect(styleTags).toContain(themes.original.material);
      expect(styleTags).toContain(themes.tokyoDark.material);
      expect(styleTags).toContain(themes.highContrast.material);
    } finally {
      sheet.seal();
    }
  });

  it('preserves default box-sizing when rendered without styleReset', () => {
    const { container } = renderWithTheme(
      <GroupBox style={{ width: '300px' }} label='Sized'>
        Content
      </GroupBox>
    );
    const groupBox = container.firstChild as HTMLFieldSetElement;

    expect(getComputedStyle(groupBox).boxSizing).not.toBe('border-box');
  });

  it('preserves legend and children with polymorphic as prop and styled(GroupBox)', () => {
    const CustomGroupBox = styled(GroupBox)`
      margin-top: 24px;
      padding: 20px;
    `;
    const CustomRoot = forwardRef<
      HTMLDivElement,
      HTMLAttributes<HTMLDivElement>
    >((props, ref) => <div data-custom='yes' ref={ref} {...props} />);
    CustomRoot.displayName = 'CustomRoot';

    const { container, rerender } = renderWithTheme(
      <CustomGroupBox
        className='consumer-box'
        style={{ width: '320px' }}
        label='Styled'
      >
        Body
      </CustomGroupBox>
    );
    const styledBox = container.firstChild as HTMLElement;

    expect(styledBox.tagName).toBe('FIELDSET');
    expect(styledBox).toHaveClass(GROUP_BOX_CLASS_NAME, 'consumer-box');
    expect(styledBox.querySelector('legend')?.textContent).toBe('Styled');
    expect(styledBox).toHaveStyle({ width: '320px' });
    expect(getComputedStyle(styledBox).marginTop).toBe('24px');
    expect(getComputedStyle(styledBox).padding).toBe('20px');

    rerender(
      <GroupBox as='section' label='Section'>
        Body
      </GroupBox>
    );
    const sectionBox = container.firstChild as HTMLElement;
    expect(sectionBox.tagName).toBe('SECTION');
    expect(sectionBox).toHaveClass(GROUP_BOX_CLASS_NAME);
    expect(sectionBox.querySelector('legend')?.textContent).toBe('Section');

    rerender(
      <GroupBox as={CustomRoot} label='Custom'>
        Body
      </GroupBox>
    );
    const customEl = container.firstChild as HTMLElement;
    expect(customEl.tagName).toBe('DIV');
    expect(customEl).toHaveAttribute('data-custom', 'yes');
    expect(customEl.querySelector('legend')?.textContent).toBe('Custom');
  });

  it('supports interactive Checkbox in legend to toggle disabled state and descendant controls', () => {
    function ToggleGroupBox() {
      const [disabled, setDisabled] = useState(true);
      return (
        <form>
          <GroupBox
            disabled={disabled}
            label={
              <Checkbox
                name='legendToggle'
                label='Enable'
                checked={!disabled}
                onChange={() => setDisabled(prev => !prev)}
              />
            }
          >
            <input name='username' defaultValue='alice' />
            <button type='submit'>Save</button>
            <Checkbox name='enabledFlag' label='Enabled' defaultChecked />
            <TextInput name='bio' defaultValue='retro' />
          </GroupBox>
        </form>
      );
    }

    const { container, getByRole } = renderWithTheme(<ToggleGroupBox />);
    const form = container.querySelector('form') as HTMLFormElement;
    const groupBox = container.querySelector(
      `.${GROUP_BOX_CLASS_NAME}`
    ) as HTMLFieldSetElement;
    const legendCheckbox = getByRole('checkbox', {
      name: 'Enable'
    }) as HTMLInputElement;
    const usernameInput = form.querySelector(
      'input[name="username"]'
    ) as HTMLInputElement;
    const saveButton = getByRole('button', {
      name: 'Save'
    }) as HTMLButtonElement;
    const bodyCheckbox = getByRole('checkbox', {
      name: 'Enabled'
    }) as HTMLInputElement;
    const textInput = form.querySelector(
      'input[name="bio"]'
    ) as HTMLInputElement;

    expect(groupBox.disabled).toBe(true);
    expect(groupBox).toHaveAttribute('disabled');
    expect(groupBox).toHaveAttribute('aria-disabled', 'true');
    expect(groupBox).toHaveAttribute('data-disabled', '');

    expect(legendCheckbox).not.toBeDisabled();
    expect(usernameInput).toBeDisabled();
    expect(saveButton).toBeDisabled();
    expect(bodyCheckbox).toBeDisabled();
    expect(textInput).toBeDisabled();

    legendCheckbox.focus();
    expect(document.activeElement).toBe(legendCheckbox);

    const disabledFormData = new FormData(form);
    expect(disabledFormData.has('username')).toBe(false);
    expect(disabledFormData.has('enabledFlag')).toBe(false);
    expect(disabledFormData.has('bio')).toBe(false);

    fireEvent.click(legendCheckbox);
    expect(groupBox.disabled).toBe(false);
    expect(groupBox).not.toHaveAttribute('disabled');
    expect(groupBox).toHaveAttribute('aria-disabled', 'false');
    expect(groupBox).not.toHaveAttribute('data-disabled');
    expect(usernameInput).not.toBeDisabled();
    expect(saveButton).not.toBeDisabled();
    expect(bodyCheckbox).not.toBeDisabled();
    expect(textInput).not.toBeDisabled();

    const enabledFormData = new FormData(form);
    expect(enabledFormData.get('username')).toBe('alice');
    expect(enabledFormData.get('enabledFlag')).toBe('on');
    expect(enabledFormData.get('bio')).toBe('retro');

    fireEvent.click(legendCheckbox);
    expect(groupBox.disabled).toBe(true);
    expect(groupBox).toHaveAttribute('disabled');
    expect(groupBox).toHaveAttribute('aria-disabled', 'true');
    expect(groupBox).toHaveAttribute('data-disabled', '');
    expect(usernameInput).toBeDisabled();
  });

  it('enforces native fieldset disabled semantics for root GroupBox, Fieldset alias, and nested fieldsets', () => {
    const onSave = vi.fn();
    const { container, getByRole } = renderWithTheme(
      <form>
        <GroupBox disabled label='Settings'>
          <input name='username' defaultValue='alice' />
          <button type='button' onClick={onSave}>
            Save
          </button>
          <Checkbox name='enabled' label='Enabled' defaultChecked />
          <TextInput name='notes' defaultValue='hello' />
          <GroupBox label='Nested'>
            <input name='nestedField' defaultValue='inner' />
          </GroupBox>
        </GroupBox>
        <GroupBox label='Outer enabled'>
          <input name='outerField' defaultValue='outer' />
          <Fieldset disabled variant='flat' label='Inner disabled'>
            <input name='innerDisabledField' defaultValue='locked' />
          </Fieldset>
        </GroupBox>
      </form>
    );

    const form = container.querySelector('form') as HTMLFormElement;
    const fieldsets = Array.from(form.querySelectorAll('fieldset'));
    expect(fieldsets).toHaveLength(4);
    const [settingsBox, nestedBox, outerEnabledBox, innerDisabledBox] =
      fieldsets;
    if (!settingsBox || !nestedBox || !outerEnabledBox || !innerDisabledBox) {
      throw new Error('Expected four fieldsets');
    }
    const saveButton = getByRole('button', { name: 'Save' });
    const nestedInput = form.querySelector(
      'input[name="nestedField"]'
    ) as HTMLInputElement;
    const outerInput = form.querySelector(
      'input[name="outerField"]'
    ) as HTMLInputElement;
    const innerDisabledInput = form.querySelector(
      'input[name="innerDisabledField"]'
    ) as HTMLInputElement;

    expect(settingsBox.disabled).toBe(true);
    expect(saveButton).toBeDisabled();
    expect(saveButton.matches(':disabled')).toBe(true);
    expect(nestedBox.disabled).toBe(false);
    expect(nestedInput).toBeDisabled();
    expect(outerEnabledBox.disabled).toBe(false);
    expect(outerInput).not.toBeDisabled();
    expect(innerDisabledBox.disabled).toBe(true);
    expect(innerDisabledInput).toBeDisabled();

    saveButton.click();
    expect(onSave).not.toHaveBeenCalled();

    const data = new FormData(form);
    expect(data.has('username')).toBe(false);
    expect(data.has('enabled')).toBe(false);
    expect(data.has('notes')).toBe(false);
    expect(data.has('nestedField')).toBe(false);
    expect(data.get('outerField')).toBe('outer');
    expect(data.has('innerDisabledField')).toBe(false);
  });

  it('does not forward disabled attribute to non-fieldset polymorphic root targets', () => {
    const CustomRoot = forwardRef<
      HTMLDivElement,
      HTMLAttributes<HTMLDivElement>
    >((props, ref) => <div data-custom='yes' ref={ref} {...props} />);
    CustomRoot.displayName = 'CustomRoot';

    const { container } = renderWithTheme(
      <div>
        <GroupBox as='div' disabled label='Div box'>
          <input name='divInput' />
        </GroupBox>
        <GroupBox as='section' disabled label='Section box'>
          Body
        </GroupBox>
        <GroupBox as={CustomRoot} disabled label='Custom box'>
          Body
        </GroupBox>
        <GroupBox as='fieldset' disabled label='Explicit fieldset'>
          <input name='fieldsetInput' />
        </GroupBox>
      </div>
    );

    const divBox = container.querySelector(
      `div.${GROUP_BOX_CLASS_NAME}:not([data-custom])`
    ) as HTMLDivElement;
    const sectionBox = container.querySelector(
      `section.${GROUP_BOX_CLASS_NAME}`
    ) as HTMLElement;
    const customBox = container.querySelector(
      `[data-custom="yes"].${GROUP_BOX_CLASS_NAME}`
    ) as HTMLDivElement;
    const fieldsetBox = container.querySelector(
      `fieldset.${GROUP_BOX_CLASS_NAME}`
    ) as HTMLFieldSetElement;

    for (const nonFieldset of [divBox, sectionBox, customBox]) {
      expect(nonFieldset).not.toHaveAttribute('disabled');
      expect(nonFieldset).toHaveAttribute('aria-disabled', 'true');
      expect(nonFieldset).toHaveAttribute('data-disabled', '');
    }

    expect(fieldsetBox.disabled).toBe(true);
    expect(fieldsetBox).toHaveAttribute('disabled');
    expect(
      fieldsetBox.querySelector('input[name="fieldsetInput"]')
    ).toBeDisabled();
    expect(divBox.querySelector('input[name="divInput"]')).not.toBeDisabled();
  });
});

describe('<GroupBox /> (standalone entry with GroupBox.css)', () => {
  let removeGroupBoxStyle: (() => void) | undefined;

  beforeAll(() => {
    removeGroupBoxStyle = injectStyle(groupBoxCss);
  });

  afterAll(() => {
    removeGroupBoxStyle?.();
  });

  it('renders a native fieldset with default attributes without ThemeProvider', () => {
    const { container } = render(<StandaloneGroupBox />);
    const groupBox = container.firstChild as HTMLFieldSetElement;

    expect(groupBox).toBeInTheDocument();
    expect(groupBox.tagName).toBe('FIELDSET');
    expect(groupBox).toHaveClass(GROUP_BOX_CLASS_NAME);
    expect(groupBox).toHaveAttribute('data-variant', 'default');
    expect(groupBox).toHaveAttribute('aria-disabled', 'false');
    expect(groupBox).not.toHaveAttribute('data-disabled');
    expect(groupBox).not.toHaveAttribute('disabled');
  });

  it('renders children and accessible legend including numeric 0', () => {
    const { getByRole, rerender, container } = render(
      <StandaloneGroupBox label='Name:'>
        <span>Hi there!</span>
      </StandaloneGroupBox>
    );
    const groupBox = getByRole('group', { name: 'Name:' });
    const legend = groupBox.querySelector('legend');

    expect(legend).toHaveClass(GROUP_BOX_LEGEND_CLASS_NAME);
    expect(groupBox.textContent).toContain('Hi there!');

    rerender(<StandaloneGroupBox label={0} />);
    expect(container.querySelector('legend')?.textContent).toBe('0');

    rerender(<StandaloneGroupBox label='' />);
    expect(container.querySelector('legend')).not.toBeInTheDocument();

    rerender(<StandaloneGroupBox label={false} />);
    expect(container.querySelector('legend')).not.toBeInTheDocument();
  });

  it('switches between default and flat variants and forwards refs', () => {
    const objectRef = createRef<HTMLFieldSetElement>();
    const callbackRef = vi.fn();

    const { container, rerender } = render(
      <StandaloneGroupBox ref={objectRef} label='Default' />
    );
    const groupBox = container.firstChild as HTMLFieldSetElement;

    expect(objectRef.current).toBe(groupBox);
    expect(groupBox).toHaveAttribute('data-variant', 'default');
    expect(getComputedStyle(groupBox).boxShadow).not.toBe('none');

    rerender(
      <StandaloneGroupBox ref={callbackRef} variant='flat' label='Flat' />
    );
    expect(callbackRef).toHaveBeenCalledWith(groupBox);
    expect(groupBox).toHaveAttribute('data-variant', 'flat');
    expect(getComputedStyle(groupBox).boxShadow).toBe('none');
  });

  it('applies --react95-* theme tokens across light, dark, and high-contrast themes', () => {
    const removeThemes = injectStyle(themesToCss(themes));
    const removeSingleTheme = injectStyle(themeToCss(themes.tokyoDark));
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
              <StandaloneGroupBox label={themeName}>Content</StandaloneGroupBox>
              <StandaloneGroupBox
                variant='flat'
                label={`${themeName} flat`}
                disabled
              >
                Disabled flat
              </StandaloneGroupBox>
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
      removeSingleTheme();
      removeThemes();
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

  it('beats element-level fieldset/legend resets while allowing consumer class overrides', () => {
    const removeReset = injectStyle(`
      fieldset, legend { margin: 0; padding: 0; border: 0; }
      .consumer-override { margin-top: 24px; padding: 20px; }
    `);
    try {
      const { container } = render(
        <div>
          <StandaloneGroupBox label='Standalone'>Body</StandaloneGroupBox>
          <StandaloneGroupBox className='consumer-override' label='Override'>
            Body
          </StandaloneGroupBox>
          <div
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{
              __html:
                '<fieldset class="react95-groupbox"><legend>Plain</legend>Body</fieldset>'
            }}
          />
        </div>
      );

      const fieldsets = Array.from(container.querySelectorAll('fieldset'));
      expect(fieldsets).toHaveLength(3);
      const [standaloneEl, overrideEl, plainEl] = fieldsets;
      if (!standaloneEl || !overrideEl || !plainEl) {
        return;
      }

      for (const el of [standaloneEl, plainEl]) {
        const cs = getComputedStyle(el);
        expect(cs.marginTop).toBe('8px');
        expect(cs.padding).toBe('16px');
        expect(cs.borderTopWidth).toBe('2px');
        const legend = el.querySelector('legend');
        expect(legend).not.toBeNull();
        expect(getComputedStyle(legend as HTMLLegendElement).paddingLeft).toBe(
          '8px'
        );
      }

      expect(getComputedStyle(overrideEl).marginTop).toBe('24px');
      expect(getComputedStyle(overrideEl).padding).toBe('20px');
    } finally {
      removeReset();
    }
  });

  it('applies native fieldset disabled semantics in standalone entry and omits disabled on non-fieldset targets', () => {
    const { container, rerender } = render(
      <form>
        <StandaloneGroupBox
          disabled
          label={<input type='checkbox' name='legendControl' defaultChecked />}
        >
          <input name='standaloneInput' defaultValue='val' />
          <button type='submit'>Submit</button>
        </StandaloneGroupBox>
      </form>
    );

    const form = container.querySelector('form') as HTMLFormElement;
    const fieldset = form.querySelector('fieldset') as HTMLFieldSetElement;
    const legendControl = form.querySelector(
      'input[name="legendControl"]'
    ) as HTMLInputElement;
    const bodyInput = form.querySelector(
      'input[name="standaloneInput"]'
    ) as HTMLInputElement;
    const button = form.querySelector('button') as HTMLButtonElement;

    expect(fieldset.disabled).toBe(true);
    expect(fieldset).toHaveAttribute('disabled');
    expect(fieldset).toHaveAttribute('aria-disabled', 'true');
    expect(fieldset).toHaveAttribute('data-disabled', '');
    expect(legendControl).not.toBeDisabled();
    expect(bodyInput).toBeDisabled();
    expect(button).toBeDisabled();

    const disabledData = new FormData(form);
    expect(disabledData.get('legendControl')).toBe('on');
    expect(disabledData.has('standaloneInput')).toBe(false);

    rerender(
      <form>
        <StandaloneGroupBox as='div' disabled label='Non-fieldset'>
          <input name='standaloneInput' defaultValue='val' />
        </StandaloneGroupBox>
      </form>
    );

    const divBox = form.querySelector(
      `div.${GROUP_BOX_CLASS_NAME}`
    ) as HTMLDivElement;
    expect(divBox).not.toHaveAttribute('disabled');
    expect(divBox).toHaveAttribute('aria-disabled', 'true');
    expect(divBox).toHaveAttribute('data-disabled', '');
    expect(
      divBox.querySelector('input[name="standaloneInput"]')
    ).not.toBeDisabled();
  });

  it('renders deterministic SSR markup without ThemeProvider', () => {
    const element = (
      <StandaloneGroupBox variant='flat' label='Settings' disabled>
        <span>Body</span>
      </StandaloneGroupBox>
    );

    const ssrHtml = renderToString(element);
    const staticHtml = renderToStaticMarkup(element);

    expect(ssrHtml).toContain(`class="${GROUP_BOX_CLASS_NAME}"`);
    expect(ssrHtml).toContain(`class="${GROUP_BOX_LEGEND_CLASS_NAME}"`);
    expect(ssrHtml).toContain('data-variant="flat"');
    expect(ssrHtml).toContain('data-disabled=""');
    expect(ssrHtml).toContain('aria-disabled="true"');
    expect(ssrHtml).toMatch(/<fieldset\b[^>]*\sdisabled(?:="")?[\s>]/);
    expect(staticHtml).toContain(
      `<legend class="${GROUP_BOX_LEGEND_CLASS_NAME}">Settings</legend>`
    );
    expect(staticHtml).toContain('<span>Body</span>');

    const ariaOnlyHtml = renderToStaticMarkup(
      <StandaloneGroupBox aria-disabled='true' label='Aria only'>
        <span>Body</span>
      </StandaloneGroupBox>
    );
    expect(ariaOnlyHtml).toContain('aria-disabled="true"');
    expect(ariaOnlyHtml).not.toMatch(/<fieldset\b[^>]*\sdisabled(?:="")?[\s>]/);

    const divDisabledHtml = renderToStaticMarkup(
      <StandaloneGroupBox as='div' disabled label='Div disabled'>
        <span>Body</span>
      </StandaloneGroupBox>
    );
    expect(divDisabledHtml).toContain('aria-disabled="true"');
    expect(divDisabledHtml).toContain('data-disabled=""');
    expect(divDisabledHtml).not.toMatch(/<div\b[^>]*\sdisabled(?:="")?[\s>]/);
  });
});
