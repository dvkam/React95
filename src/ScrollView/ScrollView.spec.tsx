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
import {
  ScrollView as RootScrollView,
  StyledScrollView as RootStyledScrollView
} from '../index';
import {
  SCROLL_VIEW_CLASS_NAME,
  SCROLL_VIEW_CONTENT_CLASS_NAME,
  ScrollView
} from './ScrollView';

const currentDir = dirname(fileURLToPath(import.meta.url));
const scrollViewCss = readFileSync(
  resolve(currentDir, 'ScrollView.css'),
  'utf8'
);

function injectStyle(cssText: string) {
  const styleEl = document.createElement('style');
  styleEl.textContent = cssText;
  document.head.appendChild(styleEl);
  return () => {
    styleEl.remove();
  };
}

describe('<ScrollView />', () => {
  let removeScrollViewStyle: (() => void) | undefined;

  beforeAll(() => {
    removeScrollViewStyle = injectStyle(scrollViewCss);
  });

  afterAll(() => {
    removeScrollViewStyle?.();
  });

  it('should render scrollview', () => {
    const { container } = render(<ScrollView />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toBeInTheDocument();
    expect(scrollView).toHaveClass(SCROLL_VIEW_CLASS_NAME);
    expect(scrollView?.firstElementChild).toHaveClass(
      SCROLL_VIEW_CONTENT_CLASS_NAME
    );
  });

  it('should render custom styles', () => {
    const { container } = render(
      <ScrollView style={{ backgroundColor: 'papayawhip' }} />
    );
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveAttribute(
      'style',
      'background-color: papayawhip;'
    );
  });

  it('should render children', async () => {
    const { findByText } = render(
      <ScrollView>
        <span>Cool ScrollView</span>
      </ScrollView>
    );
    const content = await findByText(/cool scrollview/i);

    expect(content).toBeInTheDocument();
    expect(content.parentElement).toHaveClass(SCROLL_VIEW_CONTENT_CLASS_NAME);
  });

  it('should render custom props', () => {
    const customProps = { title: 'scrollview' };
    const { container } = render(<ScrollView {...customProps} />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveAttribute('title', 'scrollview');
  });

  it('merges className without duplicating react95-scrollview', () => {
    const { container: merged } = render(
      <ScrollView className='custom-pane'>Merged</ScrollView>
    );
    expect(merged.firstElementChild).toHaveClass(
      SCROLL_VIEW_CLASS_NAME,
      'custom-pane'
    );

    const { container: deduped } = render(
      <ScrollView className={`${SCROLL_VIEW_CLASS_NAME} custom-pane`}>
        Deduped
      </ScrollView>
    );
    expect((deduped.firstElementChild as HTMLElement).className).toBe(
      `${SCROLL_VIEW_CLASS_NAME} custom-pane`
    );
  });

  it('controls shadow with data-shadow without leaking shadow prop', () => {
    const { container, rerender } = render(<ScrollView>Default</ScrollView>);
    const scrollView = container.firstElementChild as HTMLElement;

    expect(scrollView).not.toHaveAttribute('data-shadow');
    expect(scrollView).not.toHaveAttribute('shadow');

    rerender(<ScrollView shadow={false}>Flat shadow</ScrollView>);

    expect(scrollView).toHaveAttribute('data-shadow', 'false');
    expect(scrollView).not.toHaveAttribute('shadow');
  });

  it('forwards ref and supports polymorphic as prop', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ScrollView as='section' ref={ref} shadow={false}>
        Section view
      </ScrollView>
    );
    const el = container.firstElementChild as HTMLElement;

    expect(el.tagName).toBe('SECTION');
    expect(el).toHaveClass(SCROLL_VIEW_CLASS_NAME);
    expect(el).toHaveAttribute('data-shadow', 'false');
    expect(ref.current).toBe(el);
  });

  it('beats styleReset element rules for plain HTML scrollviews', () => {
    const removeReset = injectStyle(styleReset);
    const removeTheme = injectStyle(themeToCss(themes.original));
    try {
      const { container } = render(
        <div className={SCROLL_VIEW_CLASS_NAME}>
          <div className={SCROLL_VIEW_CONTENT_CLASS_NAME}>Plain HTML</div>
        </div>
      );
      const outer = container.firstElementChild as HTMLElement;
      const inner = outer.firstElementChild as HTMLElement;

      expect(getComputedStyle(outer).padding).toBe('2px');
      expect(getComputedStyle(outer).borderTopWidth).toBe('2px');
      expect(getComputedStyle(outer).borderTopStyle).toBe('solid');
      expect(getComputedStyle(inner).padding).toBe('4px');
      expect(getComputedStyle(inner).overflow).toBe('auto');
      expect(scrollViewCss).toContain('var(--react95-border-dark, #848584)');
      expect(scrollViewCss).toContain('var(--react95-border-darkest, #0a0a0a)');
      expect(scrollViewCss).toContain('var(--react95-material-text, #0a0a0a)');
    } finally {
      removeTheme();
      removeReset();
    }
  });

  it('applies theme tokens via static themes CSS for plain HTML', () => {
    const removeAllThemes = injectStyle(themesToCss(themes));
    try {
      const { container } = render(
        <div data-react95-theme='tokyoDark'>
          <div className={SCROLL_VIEW_CLASS_NAME}>
            <div className={SCROLL_VIEW_CONTENT_CLASS_NAME}>Tokyo Dark</div>
          </div>
        </div>
      );
      const wrapper = container.firstElementChild as HTMLElement;
      expect(
        getComputedStyle(wrapper)
          .getPropertyValue('--react95-border-dark')
          .trim()
      ).toBe(themes.tokyoDark.borderDark);
      expect(
        getComputedStyle(wrapper).getPropertyValue('--react95-material').trim()
      ).toBe(themes.tokyoDark.material);
    } finally {
      removeAllThemes();
    }
  });

  describe('root compatibility layer', () => {
    it('preserves ThemeProvider tokens, custom style, and polymorphic as prop', () => {
      const { container } = render(
        <ThemeProvider theme={themes.rainyDay}>
          <RootScrollView
            as='section'
            shadow={false}
            style={{ backgroundColor: 'papayawhip' }}
          >
            Root themed
          </RootScrollView>
        </ThemeProvider>
      );
      const el = container.querySelector(
        `.${SCROLL_VIEW_CLASS_NAME}`
      ) as HTMLElement;

      expect(el).not.toBeNull();
      expect(el.tagName).toBe('SECTION');
      expect(el).not.toHaveAttribute('as');
      expect(el).toHaveAttribute('style', 'background-color: papayawhip;');
      expect(el).toHaveAttribute('data-shadow', 'false');
    });

    it('supports polymorphic as prop on StyledScrollView without leaking as attribute', () => {
      const { container } = render(
        <ThemeProvider theme={themes.original}>
          <RootStyledScrollView as='section' shadow>
            Polymorphic frame
          </RootStyledScrollView>
        </ThemeProvider>
      );
      const el = container.querySelector(
        `.${SCROLL_VIEW_CLASS_NAME}`
      ) as HTMLElement;

      expect(el).not.toBeNull();
      expect(el.tagName).toBe('SECTION');
      expect(el).not.toHaveAttribute('as');
      expect(el).not.toHaveAttribute('data-shadow');
    });

    it('supports styled(ScrollView) wrapping', () => {
      const CustomScrollView = styled(RootScrollView)`
        padding: 12px;
      `;
      const { container } = render(
        <ThemeProvider theme={themes.original}>
          <CustomScrollView>Wrapped</CustomScrollView>
        </ThemeProvider>
      );
      const el = container.querySelector(
        `.${SCROLL_VIEW_CLASS_NAME}`
      ) as HTMLElement;

      expect(el).toHaveClass(SCROLL_VIEW_CLASS_NAME);
      expect(getComputedStyle(el).padding).toBe('12px');
    });

    it('supports styled(StyledScrollView) wrapping and strips non-DOM props', () => {
      const CustomFrame = styled(RootStyledScrollView)<{
        fullWidth?: boolean;
        variant?: string;
      }>`
        padding: 0;
        width: ${({ fullWidth }) => (fullWidth ? '100%' : 'auto')};
      `;
      const { container, rerender } = render(
        <ThemeProvider theme={themes.original}>
          <CustomFrame fullWidth variant='default'>
            Frame body
          </CustomFrame>
        </ThemeProvider>
      );
      const el = container.querySelector(
        `.${SCROLL_VIEW_CLASS_NAME}`
      ) as HTMLElement;

      expect(el).toHaveClass(SCROLL_VIEW_CLASS_NAME);
      expect(el).toHaveAttribute('data-shadow', 'false');
      expect(el).not.toHaveAttribute('shadow');
      expect(el).not.toHaveAttribute('fullWidth');
      expect(el).not.toHaveAttribute('variant');
      expect(el.querySelector(`.${SCROLL_VIEW_CONTENT_CLASS_NAME}`)).toBeNull();
      expect(getComputedStyle(el).padding).toBe('0px');
      expect(getComputedStyle(el).width).toBe('100%');

      rerender(
        <ThemeProvider theme={themes.original}>
          <CustomFrame fullWidth shadow>
            Frame shadow
          </CustomFrame>
        </ThemeProvider>
      );
      expect(el).not.toHaveAttribute('data-shadow');
    });

    it('skips self-referencing cssVarTheme tokens without dropping prefix-matching vars', () => {
      const sheet = new ServerStyleSheet();
      try {
        renderToString(
          sheet.collectStyles(
            <ThemeProvider theme={cssVarTheme}>
              <RootScrollView>Self ref</RootScrollView>
            </ThemeProvider>
          )
        );
        const cssVarOutput = sheet.getStyleTags();
        expect(cssVarOutput).not.toContain('--react95-border-dark:');
        expect(cssVarOutput).not.toContain('--react95-material:');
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
                borderDark: 'var(--react95-border-dark-custom, #123456)',
                material: 'var(--react95-material-dark)'
              }}
            >
              <RootScrollView>Custom var</RootScrollView>
            </ThemeProvider>
          )
        );
        const customOutput = customSheet.getStyleTags();
        expect(customOutput).toContain(
          '--react95-border-dark:var(--react95-border-dark-custom,#123456)'
        );
        expect(customOutput).toContain(
          '--react95-material:var(--react95-material-dark)'
        );
      } finally {
        customSheet.seal();
      }
    });

    it('emits shared stylesheet once in ServerStyleSheet before styled(ScrollView) overrides', () => {
      const CustomScrollView = styled(RootScrollView)`
        padding: 10px;
        border-left-color: rgb(220, 20, 60);
      `;
      const CustomFrame = styled(RootStyledScrollView)`
        padding: 0px;
      `;
      const sheet = new ServerStyleSheet();
      try {
        const html = renderToStaticMarkup(
          sheet.collectStyles(
            <div>
              <ThemeProvider theme={themes.original}>
                <CustomScrollView>SSR Original</CustomScrollView>
              </ThemeProvider>
              <ThemeProvider theme={themes.tokyoDark}>
                <RootScrollView>SSR Dark</RootScrollView>
                <CustomFrame shadow>SSR Frame</CustomFrame>
              </ThemeProvider>
            </div>
          )
        );
        const styles = sheet.getStyleTags();
        expect(html).toContain('react95-scrollview');
        expect(html).toContain('react95-scrollview-content');
        expect(html).not.toContain('<style');
        expect((styles.match(/line-height:1\.5/g) ?? []).length).toBe(2);
        expect(styles).toContain('var(--react95-border-dark,#848584)');
        expect(styles).toContain(
          `--react95-border-dark:${themes.tokyoDark.borderDark}`
        );
        expect(
          styles.indexOf('var(--react95-border-dark,#848584)')
        ).toBeLessThan(styles.indexOf('border-left-color:rgb(220,20,60)'));
        expect(styles.indexOf('padding:2px')).toBeLessThan(
          styles.indexOf('padding:10px')
        );
        expect(styles.indexOf('padding:2px')).toBeLessThan(
          styles.indexOf('padding:0px')
        );
      } finally {
        sheet.seal();
      }
    });
  });
});
