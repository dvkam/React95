import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { renderWithTheme } from '../../test/utils';
import themes from '../common/themes';
import { cssVarTheme, themeToCss } from '../common/themes/css';
import {
  WINDOW_CLASS_NAME,
  WINDOW_RESIZE_HANDLE_CLASS_NAME,
  Window
} from './Window';
import { Window as RootWindow } from './WindowCompat';

import windowCss from './Window.css?raw';

describe('<Window />', () => {
  it('renders Window without ThemeProvider', () => {
    const { container } = render(<Window />);
    const windowEl = container.firstChild as HTMLDivElement;

    expect(windowEl).toBeInTheDocument();
    expect(windowEl).toHaveClass(WINDOW_CLASS_NAME);
    expect(windowEl).toHaveAttribute('data-shadow', 'true');
  });

  it('renders children and forwards ref, className, style, and as', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText, container } = render(
      <Window
        as='section'
        className='custom-window'
        ref={ref}
        style={{ width: 350 }}
      >
        <span>Hi there!</span>
      </Window>
    );

    const windowEl = container.firstChild as HTMLElement;
    expect(windowEl.tagName).toBe('SECTION');
    expect(windowEl).toBe(ref.current);
    expect(windowEl).toHaveClass(WINDOW_CLASS_NAME, 'custom-window');
    expect(windowEl).toHaveStyle({ width: '350px' });
    expect(getByText('Hi there!')).toBeInTheDocument();
  });

  it('sets data-shadow to false when shadow is false', () => {
    const { container } = render(<Window shadow={false} />);
    const windowEl = container.firstChild as HTMLDivElement;

    expect(windowEl).toHaveAttribute('data-shadow', 'false');
  });

  describe('prop: resizable', () => {
    it('does not render resize handle by default', () => {
      const { queryByTestId } = render(<Window />);

      expect(queryByTestId('resizeHandle')).not.toBeInTheDocument();
    });

    it('renders resize handle when set to true', () => {
      const { queryByTestId } = render(<Window resizable />);
      const handle = queryByTestId('resizeHandle');

      expect(handle).toBeInTheDocument();
      expect(handle).toHaveClass(WINDOW_RESIZE_HANDLE_CLASS_NAME);
    });

    it('passes resizeRef to the resizable element', () => {
      const ref = createRef<HTMLSpanElement>();
      const { queryByTestId } = render(<Window resizable resizeRef={ref} />);

      expect(queryByTestId('resizeHandle')).toBe(ref.current);
    });
  });

  it('renders standalone SSR markup without injecting a style tag', () => {
    const html = renderToStaticMarkup(
      <Window resizable shadow={false}>
        Body
      </Window>
    );

    expect(html).toContain(`class="${WINDOW_CLASS_NAME}"`);
    expect(html).toContain('data-shadow="false"');
    expect(html).toContain(`class="${WINDOW_RESIZE_HANDLE_CLASS_NAME}"`);
    expect(html).not.toContain('<style');
  });

  it('styles plain HTML markup with Window.css and theme CSS', () => {
    const { container } = render(
      <>
        <style>{themeToCss(themes.original)}</style>
        <style>{windowCss}</style>
        <div className={WINDOW_CLASS_NAME} data-testid='plain-window'>
          <span
            className={WINDOW_RESIZE_HANDLE_CLASS_NAME}
            data-testid='plain-handle'
          />
        </div>
        <div
          className={WINDOW_CLASS_NAME}
          data-shadow='false'
          data-testid='plain-window-flat'
        />
      </>
    );

    const plainWindow = container.querySelector(
      '[data-testid="plain-window"]'
    ) as HTMLDivElement;
    const flatWindow = container.querySelector(
      '[data-testid="plain-window-flat"]'
    ) as HTMLDivElement;
    const handle = container.querySelector(
      '[data-testid="plain-handle"]'
    ) as HTMLSpanElement;

    expect(getComputedStyle(plainWindow).position).toBe('relative');
    expect(getComputedStyle(plainWindow).padding).toBe('4px');
    expect(getComputedStyle(plainWindow).boxShadow).toContain(
      'rgba(0, 0, 0, 0.35) 4px 4px 10px'
    );
    expect(getComputedStyle(flatWindow).boxShadow).not.toContain(
      'rgba(0, 0, 0, 0.35)'
    );
    expect(getComputedStyle(handle).cursor).toBe('nwse-resize');
  });

  describe('root ThemeProvider compatibility', () => {
    it('bridges ThemeProvider tokens, preserves as and resizable, and supports styled(Window)', () => {
      const CustomWindow = styled(RootWindow)`
        padding: 12px;
      `;
      const { container, getByTestId } = render(
        <ThemeProvider theme={themes.tokyoDark}>
          <CustomWindow forwardedAs='section' resizable>
            Content
          </CustomWindow>
        </ThemeProvider>
      );

      const windowEl = container.firstChild as HTMLElement;
      expect(windowEl.tagName).toBe('SECTION');
      expect(windowEl).toHaveClass(WINDOW_CLASS_NAME);
      expect(getByTestId('resizeHandle')).toHaveClass(
        WINDOW_RESIZE_HANDLE_CLASS_NAME
      );
      expect(getComputedStyle(windowEl).padding).toBe('12px');
      expect(
        getComputedStyle(windowEl).getPropertyValue('--react95-material').trim()
      ).toBe(themes.tokyoDark.material);
      expect(
        getComputedStyle(windowEl)
          .getPropertyValue('--react95-border-lightest')
          .trim()
      ).toBe(themes.tokyoDark.borderLightest);

      const direct = renderWithTheme(
        <RootWindow as='article' resizable>
          Direct
        </RootWindow>
      );
      const directEl = direct.container.firstChild as HTMLElement;
      expect(directEl.tagName).toBe('ARTICLE');
      expect(directEl).toHaveClass(WINDOW_CLASS_NAME);
      expect(
        directEl.querySelector('[data-testid="resizeHandle"]')
      ).toHaveClass(WINDOW_RESIZE_HANDLE_CLASS_NAME);
    });

    it('skips self-referential cssVarTheme vars while preserving prefix-sharing and cross-token overrides', () => {
      const sheet = new ServerStyleSheet();
      try {
        const html = renderToString(
          sheet.collectStyles(
            <ThemeProvider
              theme={{
                ...cssVarTheme,
                borderDark: 'var(--react95-border-darkest)',
                material: 'var(--react95-material-dark)',
                borderLight: 'var(--react95-border-light, #dfdfdf)',
                materialText: '#112233'
              }}
            >
              <RootWindow>Themed</RootWindow>
            </ThemeProvider>
          )
        );
        const styleTags = sheet.getStyleTags();

        expect(html).not.toContain('<style');
        expect(styleTags).toContain('padding:4px;');
        expect(styleTags).not.toContain(
          '--react95-border-light:var(--react95-border-light'
        );
        expect(styleTags).not.toContain(
          '--react95-border-darkest:var(--react95-border-darkest)'
        );
        expect(styleTags).toContain(
          '--react95-border-dark:var(--react95-border-darkest);'
        );
        expect(styleTags).toContain(
          '--react95-material:var(--react95-material-dark);'
        );
        expect(styleTags).toContain('--react95-material-text:#112233;');
      } finally {
        sheet.seal();
      }
    });

    it('keeps consumer styled(Window) overrides after base rules without duplicating base CSS per theme in ServerStyleSheet SSR', () => {
      const OverrideWindow = styled(RootWindow)`
        padding: 20px;
        border: 6px solid rgb(1, 2, 3);
        background: rgb(10, 20, 30);
        box-shadow: none;
      `;
      const sheet = new ServerStyleSheet();
      try {
        const html = renderToString(
          sheet.collectStyles(
            <>
              <ThemeProvider theme={themes.original}>
                <RootWindow>Light Window</RootWindow>
              </ThemeProvider>
              <ThemeProvider theme={themes.highContrast}>
                <OverrideWindow>Dark Window</OverrideWindow>
              </ThemeProvider>
            </>
          )
        );
        const styleTags = sheet.getStyleTags();

        expect(html).toContain(WINDOW_CLASS_NAME);
        expect(html).not.toContain('<style');
        expect(styleTags.match(/padding:4px;/g) ?? []).toHaveLength(1);
        expect(styleTags).toContain(
          `--react95-material:${themes.highContrast.material};`
        );
        expect(styleTags).toContain(
          `--react95-material-text:${themes.highContrast.materialText};`
        );
        expect(styleTags.indexOf('padding:20px;')).toBeGreaterThan(
          styleTags.indexOf('padding:4px;')
        );
        expect(
          styleTags.indexOf('border:6px solid rgb(1,2,3);')
        ).toBeGreaterThan(styleTags.indexOf('border-width:2px;'));
        expect(styleTags.indexOf('box-shadow:none;')).toBeGreaterThan(
          styleTags.indexOf('padding:4px;')
        );
      } finally {
        sheet.seal();
      }
    });
  });
});
