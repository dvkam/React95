import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { renderWithTheme } from '../../test/utils';
import { BUTTON_CLASS_NAME } from '../Button/Button';
import themes from '../common/themes';
import { cssVarTheme, themeToCss } from '../common/themes/css';
import { WindowHeader as RootWindowHeader } from './WindowCompat';
import { WINDOW_HEADER_CLASS_NAME, WindowHeader } from './WindowHeader';

import windowCss from './Window.css?raw';

describe('<WindowHeader />', () => {
  it('renders WindowHeader without ThemeProvider', () => {
    const { container } = render(<WindowHeader />);
    const windowHeader = container.firstChild as HTMLDivElement;

    expect(windowHeader).toBeInTheDocument();
    expect(windowHeader).toHaveClass(WINDOW_HEADER_CLASS_NAME);
    expect(windowHeader).toHaveAttribute('data-active', 'true');
  });

  it('renders children and forwards ref, className, style, and as', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText, container } = render(
      <WindowHeader
        as='header'
        className='window-title'
        ref={ref}
        style={{ gap: 8 }}
      >
        <span>Hi there!</span>
      </WindowHeader>
    );

    const headerEl = container.firstChild as HTMLElement;
    expect(headerEl.tagName).toBe('HEADER');
    expect(headerEl).toBe(ref.current);
    expect(headerEl).toHaveClass(WINDOW_HEADER_CLASS_NAME, 'window-title');
    expect(headerEl).toHaveStyle({ gap: '8px' });
    expect(getByText('Hi there!')).toBeInTheDocument();
  });

  describe('prop: active', () => {
    it('displays active header by default', () => {
      const { container } = render(
        <>
          <style>{themeToCss(themes.original)}</style>
          <style>{windowCss}</style>
          <WindowHeader>store.exe</WindowHeader>
        </>
      );
      const windowHeader = container.querySelector(
        `.${WINDOW_HEADER_CLASS_NAME}`
      ) as HTMLDivElement;

      expect(windowHeader).toHaveAttribute('data-active', 'true');
      expect(getComputedStyle(windowHeader).color).toBe('rgb(254, 254, 254)');
      expect(getComputedStyle(windowHeader).backgroundColor).toBe(
        'rgb(6, 0, 132)'
      );
    });

    it('displays active header when set to true', () => {
      const { container } = render(<WindowHeader active />);
      const windowHeader = container.firstChild as HTMLDivElement;

      expect(windowHeader).toHaveAttribute('data-active', 'true');
    });

    it('renders non-active header when set to false', () => {
      const { container } = render(
        <>
          <style>{themeToCss(themes.original)}</style>
          <style>{windowCss}</style>
          <WindowHeader active={false}>not-active.exe</WindowHeader>
        </>
      );
      const windowHeader = container.querySelector(
        `.${WINDOW_HEADER_CLASS_NAME}`
      ) as HTMLDivElement;

      expect(windowHeader).toHaveAttribute('data-active', 'false');
      expect(getComputedStyle(windowHeader).color).toBe('rgb(198, 198, 198)');
      expect(getComputedStyle(windowHeader).backgroundColor).toBe(
        'rgb(127, 120, 127)'
      );
    });
  });

  it('sizes buttons inside WindowHeader to 27px by 31px without horizontal padding', () => {
    const { getByRole } = render(
      <>
        <style>{windowCss}</style>
        <WindowHeader>
          <span>react95.exe</span>
          <button className={BUTTON_CLASS_NAME} type='button'>
            X
          </button>
        </WindowHeader>
      </>
    );

    const button = getByRole('button');
    const style = getComputedStyle(button);
    expect(style.height).toBe('27px');
    expect(style.width).toBe('31px');
    expect(style.paddingLeft).toBe('0px');
    expect(style.paddingRight).toBe('0px');
  });

  it('renders standalone SSR markup without injecting a style tag', () => {
    const html = renderToStaticMarkup(
      <WindowHeader active={false}>store.exe</WindowHeader>
    );

    expect(html).toContain(`class="${WINDOW_HEADER_CLASS_NAME}"`);
    expect(html).toContain('data-active="false"');
    expect(html).not.toContain('<style');
  });

  describe('root ThemeProvider compatibility', () => {
    it('bridges ThemeProvider header tokens and supports styled(WindowHeader)', () => {
      const CustomHeader = styled(RootWindowHeader)`
        display: flex;
      `;
      const { container } = render(
        <ThemeProvider theme={themes.tokyoDark}>
          <CustomHeader forwardedAs='header' active={false}>
            store.exe
          </CustomHeader>
        </ThemeProvider>
      );

      const headerEl = container.firstChild as HTMLElement;
      expect(headerEl.tagName).toBe('HEADER');
      expect(headerEl).toHaveClass(WINDOW_HEADER_CLASS_NAME);
      expect(headerEl).toHaveAttribute('data-active', 'false');
      expect(getComputedStyle(headerEl).display).toBe('flex');
      expect(
        getComputedStyle(headerEl)
          .getPropertyValue('--react95-header-background')
          .trim()
      ).toBe(themes.tokyoDark.headerBackground);
      expect(
        getComputedStyle(headerEl)
          .getPropertyValue('--react95-header-not-active-background')
          .trim()
      ).toBe(themes.tokyoDark.headerNotActiveBackground);

      const direct = renderWithTheme(
        <RootWindowHeader as='header'>store.exe</RootWindowHeader>
      );
      const directEl = direct.container.firstChild as HTMLElement;
      expect(directEl.tagName).toBe('HEADER');
      expect(directEl).toHaveClass(WINDOW_HEADER_CLASS_NAME);
    });

    it('keeps consumer styled(WindowHeader) overrides after base rules without duplicating base CSS per theme in ServerStyleSheet SSR', () => {
      const OverrideHeader = styled(RootWindowHeader)`
        height: 42px;
        background: rgb(40, 50, 60);
        color: rgb(250, 251, 252);
      `;
      const sheet = new ServerStyleSheet();
      try {
        const html = renderToString(
          sheet.collectStyles(
            <>
              <ThemeProvider theme={themes.original}>
                <RootWindowHeader>Original</RootWindowHeader>
              </ThemeProvider>
              <ThemeProvider
                theme={{
                  ...cssVarTheme,
                  headerBackground: 'var(--react95-header-background, #000080)',
                  headerText: '#ffeedd'
                }}
              >
                <OverrideHeader>store.exe</OverrideHeader>
              </ThemeProvider>
            </>
          )
        );
        const styleTags = sheet.getStyleTags();

        expect(html).toContain(WINDOW_HEADER_CLASS_NAME);
        expect(html).not.toContain('<style');
        expect(styleTags.match(/line-height:33px;/g) ?? []).toHaveLength(1);
        expect(styleTags.indexOf('height:42px;')).toBeGreaterThan(
          styleTags.indexOf('line-height:33px;')
        );
        expect(styleTags).not.toContain(
          '--react95-header-background:var(--react95-header-background'
        );
        expect(styleTags).toContain('--react95-header-text:#ffeedd;');
      } finally {
        sheet.seal();
      }
    });
  });
});
