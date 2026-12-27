import { fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import {
  AppBar,
  Bar,
  ColorInput,
  DatePicker__UNSTABLE as DatePicker,
  Divider,
  Frame,
  Handle,
  Panel,
  Separator,
  Toolbar
} from '../index';
import themes from './themes';
import { cssVarTheme } from './themes/css';

describe('root layout components without standalone CSS imports', () => {
  it('preserves aliases, refs, component selectors and as', () => {
    expect(Bar).toBe(Handle);
    expect(Panel).toBe(Frame);
    expect(Divider).toBe(Separator);
    const CustomToolbar = styled(Toolbar)`
      ${Handle}, ${Separator} {
        height: 18px;
      }
    `;
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ThemeProvider theme={themes.original}>
        <CustomToolbar forwardedAs='nav'>
          <Handle as='span' size={20} />
          <Separator ref={ref} orientation='vertical' size='2rem' />
        </CustomToolbar>
      </ThemeProvider>
    );
    const toolbar = container.firstElementChild;
    expect(toolbar?.tagName).toBe('NAV');
    expect(toolbar).toHaveClass('kit95-toolbar');
    expect(toolbar?.firstElementChild?.tagName).toBe('SPAN');
    expect(toolbar?.firstElementChild).toHaveStyle({ height: '18px' });
    expect(toolbar?.lastElementChild).toBe(ref.current);
    expect(ref.current).toHaveStyle({ height: '18px' });
    expect(ref.current).not.toHaveAttribute('orientation');
    expect(ref.current).not.toHaveAttribute('size');
  });

  it('filters extension props on native tags but passes them to custom targets', () => {
    type Tint = { tint: string };
    const Target = ({
      tint,
      ...props
    }: Tint & React.HTMLAttributes<HTMLElement>) => (
      <section {...props} data-tint={tint} />
    );
    const TintedFrame = styled(Frame)<Tint>`
      color: ${props => props.tint};
    `;
    const TintedHandle = styled(Handle)<Tint>`
      color: ${props => props.tint};
    `;
    const { container } = render(
      <>
        <TintedFrame tint='red' />
        <TintedHandle tint='red' />
        <TintedFrame tint='red' forwardedAs={Target} />
        <TintedHandle tint='red' as={Target} />
      </>
    );
    expect(container.querySelector('[tint]')).toBeNull();
    expect(container.querySelectorAll('section[data-tint="red"]')).toHaveLength(
      2
    );
  });

  it('infers the event target and forwards props when Separator renders an anchor', () => {
    let destination = '';
    const { getByRole } = render(
      <Separator
        as='a'
        href='#tools'
        onClick={event => {
          event.preventDefault();
          destination = event.currentTarget.hash;
        }}
      >
        Tools
      </Separator>
    );
    fireEvent.click(getByRole('link'));
    expect(destination).toBe('#tools');
  });

  it('keeps nested theme colors when the outer theme changes', () => {
    const tree = (theme: typeof themes.original) => (
      <ThemeProvider theme={theme}>
        <AppBar position='relative'>
          <Frame as='article' className='custom'>
            Outer
          </Frame>
          <ThemeProvider theme={themes.matrix}>
            <Frame variant='field' shadow>
              Inner
            </Frame>
          </ThemeProvider>
        </AppBar>
      </ThemeProvider>
    );
    const { getByText, getByRole, rerender } = render(tree(themes.original));
    expect(getByRole('banner')).toHaveStyle({ position: 'relative' });
    const outer = getByText('Outer');
    const inner = getByText('Inner');
    expect(outer.tagName).toBe('ARTICLE');
    expect(outer).toHaveClass('kit95-frame', 'custom');
    expect(outer).toHaveStyle({ backgroundColor: themes.original.material });
    expect(inner).toHaveStyle({ backgroundColor: themes.matrix.canvas });
    rerender(tree(themes.redWine));
    expect(outer).toHaveStyle({ backgroundColor: themes.redWine.material });
    expect(inner).toHaveStyle({ backgroundColor: themes.matrix.canvas });
  });

  it('collects static rules once before overrides and skips self-referencing theme variables during SSR', () => {
    const CustomFrame = styled(Frame)`
      box-shadow: none;
      padding: 21px;
    `;
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <>
            {[themes.original, themes.matrix, cssVarTheme].map(theme => (
              <ThemeProvider key={theme.name} theme={theme}>
                <AppBar>
                  <Toolbar noPadding>
                    <Handle size={25} />
                    <Separator orientation='vertical' size={28} />
                    <CustomFrame shadow variant='field'>
                      Ready
                    </CustomFrame>
                  </Toolbar>
                </AppBar>
              </ThemeProvider>
            ))}
          </>
        )
      );
      const css = sheet.getStyleTags();
      expect(html).not.toContain('<style');
      expect(css).not.toContain('--kit95-material:var(--kit95-material)');
      for (const rule of [
        'position:fixed;',
        'padding:4px;',
        '--kit95-handle-size:100%;',
        '--kit95-separator-size:100%;',
        'font-size:1rem;'
      ]) {
        expect(css.split(rule)).toHaveLength(2);
      }
      expect(css.indexOf('padding:21px;')).toBeGreaterThan(
        css.lastIndexOf('var(--kit95-frame-inset)')
      );
    } finally {
      sheet.seal();
    }
  });

  it('supplies the internal separator and toolbar styles to ColorInput and DatePicker', () => {
    const { container } = render(
      <ThemeProvider theme={themes.original}>
        <ColorInput />
        <DatePicker date='1995-08-24' />
      </ThemeProvider>
    );
    expect(container.querySelector('.kit95-separator')).toHaveStyle({
      height: '21px',
      borderLeftWidth: '2px'
    });
    const rows = container.querySelectorAll('.kit95-toolbar');
    expect(rows).toHaveLength(2);
    for (const row of rows)
      expect(row).toHaveStyle({ display: 'flex', padding: '0px' });
  });
});
