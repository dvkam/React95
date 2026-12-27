import { render } from '@testing-library/react';
import { createRef, forwardRef } from 'react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { ColorInput as StandaloneColor } from '../ColorInput/ColorInput';
import {
  ColorInput,
  Radio,
  StyledColorInput,
  TextField,
  TextInput
} from '../index';
import { Radio as StandaloneRadio } from '../Radio/Radio';
import { TextInput as StandaloneText } from '../TextInput/TextInput';
import themes from './themes';
import { cssVarTheme } from './themes/css';

describe('input styles in the root entry', () => {
  it('keeps the TextField alias, styled overrides and the StyledColorInput selector', () => {
    const Fields = styled.div`
      ${StyledColorInput} {
        opacity: 0.4;
      }
    `;
    const WideText = styled(TextInput)`
      width: 220px;
    `;
    expect(TextField).toBe(TextInput);

    const { getByRole, getByLabelText } = render(
      <ThemeProvider theme={themes.original}>
        <Fields>
          <WideText fullWidth />
          <ColorInput aria-label='Accent' />
        </Fields>
      </ThemeProvider>
    );
    expect(getByRole('textbox').parentElement).toHaveStyle({ width: '220px' });
    expect(getByLabelText('Accent')).toHaveStyle({
      opacity: '0.4',
      position: 'absolute'
    });
  });

  it('keeps extension props off the input and textarea', () => {
    const TintedText = styled(TextInput)<{ tint: string }>`
      background: ${props => props.tint};
    `;
    const { container, getAllByRole } = render(
      <>
        <TintedText tint='red' />
        <TintedText tint='orange' multiline />
      </>
    );
    expect(getAllByRole('textbox').map(field => field.tagName)).toEqual([
      'INPUT',
      'TEXTAREA'
    ]);
    expect(container.querySelector('[tint]')).toBeNull();
  });

  it('forwards custom input targets and refs without applying as to the frame', () => {
    const Target = forwardRef<
      HTMLInputElement,
      React.InputHTMLAttributes<HTMLInputElement>
    >((props, ref) => <input {...props} data-custom='' ref={ref} />);
    const ref = createRef<HTMLInputElement>();
    const color = createRef<HTMLInputElement>();
    const { container } = render(
      <ThemeProvider theme={themes.original}>
        <TextInput as={Target} className='title' ref={ref} />
        <ColorInput as={Target} className='swatch' ref={color} />
      </ThemeProvider>
    );
    expect(container.querySelectorAll('input[data-custom]')).toHaveLength(2);
    expect(ref.current?.parentElement).toHaveClass('kit95-text-input', 'title');
    expect(color.current).toHaveClass('kit95-color-input__input', 'swatch');
    expect(color.current).toHaveStyle({ position: 'absolute' });
    expect(container.querySelector('[as]')).toBeNull();
  });

  it('collects static CSS once across themes and skips self-referencing CSS variables', () => {
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <>
            {[themes.original, themes.tokyoDark, cssVarTheme].map(theme => (
              <ThemeProvider theme={theme} key={theme.name}>
                <TextInput multiline rows={3} />
                <ColorInput />
                <Radio label='Default' />
              </ThemeProvider>
            ))}
          </>
        )
      );
      const css = sheet.getStyleTags();
      expect(html).not.toContain('<style');
      expect(css).toContain(
        `--kit95-canvas-text:${themes.tokyoDark.canvasText}`
      );
      expect(css).toContain(`--kit95-checkmark:${themes.tokyoDark.checkmark}`);
      expect(css).not.toContain('--kit95-canvas:var(--kit95-canvas)');
      for (const rule of ['min-height:27px;', 'width:35px;', 'margin:8px 0;']) {
        expect(css.split(rule)).toHaveLength(2);
      }
    } finally {
      sheet.seal();
    }
  });

  it('renders standalone controls without a styled-components stylesheet', () => {
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <form>
            <StandaloneText multiline defaultValue='Notes' />
            <StandaloneRadio label='Update' value={false} defaultChecked />
            <StandaloneColor defaultValue='#008080' />
          </form>
        )
      );
      expect(html).toContain('kit95-text-input');
      expect(html).toContain('kit95-radio');
      expect(html).toContain('kit95-color-input');
      expect(html).not.toContain('<style');
      expect(sheet.getStyleTags()).toBe('');
    } finally {
      sheet.seal();
    }
  });
});
