import { forwardRef, createRef } from 'react';
import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import type { CommonStyledProps } from '../types';
import {
  createScopedCompat,
  scopeClassCss,
  themeToCssVarDeclarations
} from './compat';
import themes from './themes';
import { cssVarTheme } from './themes/css';

describe('compat helpers', () => {
  it('skips self-referencing vars without dropping prefix-matching custom vars', () => {
    expect(themeToCssVarDeclarations(cssVarTheme, ['material', 'anchor'])).toBe(
      ''
    );

    expect(
      themeToCssVarDeclarations(
        {
          material: 'var(--react95-material-dark, #222)',
          anchor: 'var( --react95-anchor , #00f )',
          anchorVisited: '#440381'
        },
        ['material', 'anchor', 'anchorVisited']
      )
    ).toBe(
      '--react95-material: var(--react95-material-dark, #222);\n--react95-anchor-visited: #440381;'
    );
  });

  it('scopes exact class selectors without rewriting longer hyphenated names', () => {
    const cssText =
      '.react95-box { color: red; } .react95-box-label { color: blue; } .react95-box:hover { color: green; }';
    expect(scopeClassCss(cssText, 'react95-box')).toBe(
      '& { color: red; } .react95-box-label { color: blue; } &:hover { color: green; }'
    );
    expect(scopeClassCss(undefined, 'react95-box')).toBe('');
  });

  it('injects base CSS once across themes and preserves styled() override order and ref/as forwarding', () => {
    type DemoProps = CommonStyledProps & React.HTMLAttributes<HTMLDivElement>;
    const BaseDemo = forwardRef<HTMLDivElement, DemoProps>(
      ({ as = 'div', className, ...props }, ref) => {
        const Component = as as React.ElementType;
        return (
          <Component
            {...props}
            className={className ? `react95-demo ${className}` : 'react95-demo'}
            ref={ref}
          />
        );
      }
    );

    const Demo = createScopedCompat<HTMLDivElement, DemoProps>({
      Component: BaseDemo,
      rawCss: '.react95-demo{color:var(--react95-anchor,#1034a6);padding:4px}',
      className: 'react95-demo',
      themeKeys: ['anchor'],
      displayName: 'Demo'
    });
    expect(Demo.displayName).toBe('Demo');

    const CustomDemo = styled(Demo)`
      color: rgb(220, 20, 60);
    `;

    const sheet = new ServerStyleSheet();
    try {
      const html = renderToStaticMarkup(
        sheet.collectStyles(
          <div>
            <ThemeProvider theme={themes.original}>
              <CustomDemo as='section'>One</CustomDemo>
            </ThemeProvider>
            <ThemeProvider theme={themes.redWine}>
              <Demo>Two</Demo>
            </ThemeProvider>
          </div>
        )
      );
      const styles = sheet.getStyleTags();
      expect(html).toContain('<section');
      expect((styles.match(/padding:4px/g) ?? []).length).toBe(1);
      expect(styles.indexOf('var(--react95-anchor,#1034a6)')).toBeLessThan(
        styles.indexOf('color:rgb(220,20,60)')
      );
    } finally {
      sheet.seal();
    }

    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ThemeProvider theme={themes.original}>
        <Demo as='span' ref={ref}>
          Ref check
        </Demo>
      </ThemeProvider>
    );
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe('SPAN');
    expect(ref.current).toBe(el);
  });
});
