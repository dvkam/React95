import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import styleReset from '../common/styleReset';
import themes from '../common/themes';
import { cssVarTheme, themesToCss, themeToCss } from '../common/themes/css';
import { Anchor as RootAnchor } from '../index';
import { ANCHOR_CLASS_NAME, Anchor } from './Anchor';

const currentDir = dirname(fileURLToPath(import.meta.url));
const anchorCss = readFileSync(resolve(currentDir, 'Anchor.css'), 'utf8');

function injectStyle(cssText: string) {
  const styleEl = document.createElement('style');
  styleEl.textContent = cssText;
  document.head.appendChild(styleEl);
  return () => {
    styleEl.remove();
  };
}

const defaultProps = {
  children: '',
  href: ''
};

describe('<Anchor />', () => {
  let removeAnchorStyle: (() => void) | undefined;

  beforeAll(() => {
    removeAnchorStyle = injectStyle(anchorCss);
  });

  afterAll(() => {
    removeAnchorStyle?.();
  });

  it('should render href', () => {
    const { container } = render(
      <Anchor {...defaultProps} href='http://yoda.com' />
    );
    const anchorEl = container.firstChild;

    expect(anchorEl).toHaveAttribute('href', 'http://yoda.com');
  });

  it('should render children', () => {
    const { container } = render(
      <Anchor {...defaultProps}>You shall pass</Anchor>
    );
    const anchorEl = container.firstChild;

    expect(anchorEl).toHaveTextContent('You shall pass');
  });

  it('should render custom style', () => {
    const { container } = render(
      <Anchor {...defaultProps} style={{ color: 'papayawhip' }} />
    );
    const anchorEl = container.firstChild;

    expect(anchorEl).toHaveAttribute('style', 'color: papayawhip;');
  });

  it('should render custom props', () => {
    const customProps = { target: '_blank' };
    const { container } = render(<Anchor {...defaultProps} {...customProps} />);
    const anchorEl = container.firstChild;

    expect(anchorEl).toHaveAttribute('target', '_blank');
  });

  it('merges className without duplicating react95-anchor', () => {
    const { container: merged } = render(
      <Anchor className='custom-link' href='https://example.com'>
        Merged
      </Anchor>
    );
    expect(merged.firstChild).toHaveClass(ANCHOR_CLASS_NAME, 'custom-link');

    const { container: deduped } = render(
      <Anchor
        className={`${ANCHOR_CLASS_NAME} custom-link`}
        href='https://example.com'
      >
        Deduped
      </Anchor>
    );
    expect((deduped.firstChild as HTMLElement).className).toBe(
      `${ANCHOR_CLASS_NAME} custom-link`
    );
  });

  it('controls underline with data-underline without leaking underline prop', () => {
    const { container, rerender } = render(
      <Anchor href='https://example.com'>Underlined</Anchor>
    );
    const anchorEl = container.firstChild as HTMLElement;

    expect(anchorEl).not.toHaveAttribute('data-underline');
    expect(anchorEl).not.toHaveAttribute('underline');
    expect(getComputedStyle(anchorEl).textDecoration).toContain('underline');

    rerender(
      <Anchor href='https://example.com' underline={false}>
        Plain
      </Anchor>
    );

    expect(anchorEl).toHaveAttribute('data-underline', 'false');
    expect(anchorEl).not.toHaveAttribute('underline');
    expect(getComputedStyle(anchorEl).textDecoration).toContain('none');
  });

  it('forwards ref and supports polymorphic as prop', () => {
    const ref = createRef<HTMLAnchorElement>();
    const { container } = render(
      <Anchor as='span' ref={ref} underline={false}>
        Span link
      </Anchor>
    );
    const el = container.firstChild as HTMLElement;

    expect(el.tagName).toBe('SPAN');
    expect(el).toHaveClass(ANCHOR_CLASS_NAME);
    expect(el).toHaveAttribute('data-underline', 'false');
    expect(ref.current).toBe(el);
  });

  it('beats styleReset element rules for plain HTML anchors', () => {
    const removeReset = injectStyle(styleReset);
    const removeTheme = injectStyle(themeToCss(themes.original));
    try {
      const { container } = render(
        <div>
          <a className={ANCHOR_CLASS_NAME} href='https://example.com'>
            Plain HTML
          </a>
          <a
            className={ANCHOR_CLASS_NAME}
            data-underline='false'
            href='https://example.com'
          >
            No underline
          </a>
        </div>
      );
      const [defaultLink, plainLink] = container.querySelectorAll('a');
      expect(defaultLink).toBeDefined();
      expect(plainLink).toBeDefined();
      expect(
        getComputedStyle(defaultLink as HTMLElement).textDecoration
      ).toContain('underline');
      expect(
        getComputedStyle(plainLink as HTMLElement).textDecoration
      ).toContain('none');
      expect(anchorCss).toContain('var(--react95-anchor, #1034a6)');
      expect(anchorCss).toContain('var(--react95-anchor-visited, #440381)');
    } finally {
      removeTheme();
      removeReset();
    }
  });

  it('applies theme tokens via static themes CSS for plain HTML', () => {
    const removeAllThemes = injectStyle(themesToCss(themes));
    try {
      const { container } = render(
        <div data-react95-theme='redWine'>
          <a className={ANCHOR_CLASS_NAME} href='https://example.com'>
            Red wine
          </a>
        </div>
      );
      const wrapper = container.firstChild as HTMLElement;
      expect(
        getComputedStyle(wrapper).getPropertyValue('--react95-anchor').trim()
      ).toBe(themes.redWine.anchor);
      expect(
        getComputedStyle(wrapper)
          .getPropertyValue('--react95-anchor-visited')
          .trim()
      ).toBe(themes.redWine.anchorVisited);
    } finally {
      removeAllThemes();
    }
  });

  describe('root compatibility layer', () => {
    it('preserves ThemeProvider tokens, custom style, and polymorphic as prop', () => {
      const { container } = render(
        <ThemeProvider theme={themes.rainyDay}>
          <RootAnchor
            as='span'
            style={{ color: 'papayawhip' }}
            underline={false}
          >
            Root themed
          </RootAnchor>
        </ThemeProvider>
      );
      const el = container.querySelector(
        `.${ANCHOR_CLASS_NAME}`
      ) as HTMLElement;

      expect(el).not.toBeNull();
      expect(el.tagName).toBe('SPAN');
      expect(el).toHaveAttribute('style', 'color: papayawhip;');
      expect(el).toHaveAttribute('data-underline', 'false');
    });

    it('supports styled(Anchor) wrapping', () => {
      const CustomAnchor = styled(RootAnchor)`
        font-weight: 700;
      `;
      const { container } = render(
        <ThemeProvider theme={themes.original}>
          <CustomAnchor href='https://example.com'>Wrapped</CustomAnchor>
        </ThemeProvider>
      );
      const link = container.querySelector('a') as HTMLElement;

      expect(link).toHaveClass(ANCHOR_CLASS_NAME);
      expect(getComputedStyle(link).fontWeight).toBe('700');
    });

    it('skips self-referencing cssVarTheme tokens without dropping prefix-matching vars', () => {
      const sheet = new ServerStyleSheet();
      try {
        renderToString(
          sheet.collectStyles(
            <ThemeProvider theme={cssVarTheme}>
              <RootAnchor href='https://example.com'>Self ref</RootAnchor>
            </ThemeProvider>
          )
        );
        const cssVarOutput = sheet.getStyleTags();
        expect(cssVarOutput).not.toContain('--react95-anchor:');
        expect(cssVarOutput).not.toContain('--react95-anchor-visited:');
      } finally {
        sheet.seal();
      }

      const customSheet = new ServerStyleSheet();
      try {
        renderToString(
          customSheet.collectStyles(
            <ThemeProvider
              theme={{
                ...themes.original,
                anchor: 'var(--react95-anchor-custom, #123456)',
                anchorVisited: 'var(--react95-anchor-visited-custom, #654321)'
              }}
            >
              <RootAnchor href='https://example.com'>Custom var</RootAnchor>
            </ThemeProvider>
          )
        );
        const customOutput = customSheet.getStyleTags();
        expect(customOutput).toContain(
          '--react95-anchor:var(--react95-anchor-custom,#123456)'
        );
        expect(customOutput).toContain(
          '--react95-anchor-visited:var(--react95-anchor-visited-custom,#654321)'
        );
      } finally {
        customSheet.seal();
      }
    });

    it('emits shared stylesheet and theme variables in ServerStyleSheet before styled(Anchor) overrides', () => {
      const CustomAnchor = styled(RootAnchor)`
        color: rgb(220, 20, 60);
      `;
      const sheet = new ServerStyleSheet();
      try {
        const html = renderToStaticMarkup(
          sheet.collectStyles(
            <ThemeProvider theme={themes.redWine}>
              <CustomAnchor href='https://example.com'>SSR Link</CustomAnchor>
            </ThemeProvider>
          )
        );
        const styles = sheet.getStyleTags();
        expect(html).toContain('react95-anchor');
        expect(html).not.toContain('<style');
        expect(styles).toContain('var(--react95-anchor,#1034a6)');
        expect(styles).toContain('--react95-anchor:rgb(255,0,0)');
        expect(styles).toContain('--react95-anchor-visited:rgb(255,0,0)');
        expect(styles.indexOf('var(--react95-anchor,#1034a6)')).toBeLessThan(
          styles.indexOf('color:rgb(220,20,60)')
        );
      } finally {
        sheet.seal();
      }
    });
  });
});
