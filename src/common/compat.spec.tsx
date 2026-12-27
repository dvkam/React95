import { render } from '@testing-library/react';
import { forwardRef, createRef } from 'react';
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
          material: 'var(--kit95-material-dark, #222)',
          anchor: 'var( --kit95-anchor , #00f )',
          anchorVisited: '#440381'
        },
        ['material', 'anchor', 'anchorVisited']
      )
    ).toBe(
      '--kit95-material: var(--kit95-material-dark, #222);\n--kit95-anchor-visited: #440381;'
    );
  });

  it('scopes exact class selectors without rewriting longer hyphenated names', () => {
    const cssText =
      '.kit95-box { color: red; } .kit95-box-label { color: blue; } .kit95-box:hover { color: green; }';
    expect(scopeClassCss(cssText, 'kit95-box')).toBe(
      '& { color: red; } .kit95-box-label { color: blue; } &:hover { color: green; }'
    );
    expect(scopeClassCss(undefined, 'kit95-box')).toBe('');
  });

  it('injects base CSS once across themes and preserves styled() override order and ref/as forwarding', () => {
    type DemoProps = CommonStyledProps & React.HTMLAttributes<HTMLDivElement>;
    const BaseDemo = forwardRef<HTMLDivElement, DemoProps>(
      ({ as = 'div', className, ...props }, ref) => {
        const Component = as as React.ElementType;
        return (
          <Component
            {...props}
            className={className ? `kit95-demo ${className}` : 'kit95-demo'}
            ref={ref}
          />
        );
      }
    );

    const Demo = createScopedCompat<HTMLDivElement, DemoProps>({
      Component: BaseDemo,
      rawCss: '.kit95-demo{color:var(--kit95-anchor,#1034a6);padding:4px}',
      className: 'kit95-demo',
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
      expect(styles.indexOf('var(--kit95-anchor,#1034a6)')).toBeLessThan(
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
