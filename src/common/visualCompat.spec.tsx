import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { Avatar, Counter, Desktop, Hourglass, Monitor } from '../index';
import themes from './themes';
import { cssVarTheme } from './themes/css';

describe('root visual controls without standalone CSS imports', () => {
  it('keeps the Desktop alias and applies nested themes when the outer theme changes', () => {
    expect(Desktop).toBe(Monitor);
    const ref = createRef<HTMLDivElement>();
    const tree = (theme: typeof themes.original) => (
      <ThemeProvider theme={theme}>
        <Desktop
          ref={ref}
          className='custom'
          backgroundStyles={{ background: '#008080' }}
        >
          <ThemeProvider theme={themes.matrix}>
            <Avatar as='span'>MK</Avatar>
            <Counter value={95} />
          </ThemeProvider>
        </Desktop>
      </ThemeProvider>
    );
    const { getByText, getByTestId, rerender } = render(tree(themes.original));
    expect(ref.current).toHaveClass('kit95-monitor', 'custom');
    const body = getByTestId('background').parentElement;
    expect(body).toHaveStyle({ backgroundColor: themes.original.material });
    expect(getByTestId('background')).toHaveStyle({
      backgroundColor: '#008080'
    });
    const inner = getByText('MK');
    expect(inner.tagName).toBe('SPAN');
    expect(inner).toHaveStyle({ backgroundColor: themes.matrix.material });
    expect(ref.current?.querySelector('.kit95-counter')).toHaveStyle({
      borderTopColor: themes.matrix.borderDark
    });
    rerender(tree(themes.redWine));
    expect(body).toHaveStyle({ backgroundColor: themes.redWine.material });
    expect(inner).toHaveStyle({ backgroundColor: themes.matrix.material });
  });

  it('collects static CSS once across themes and keeps consumer overrides last during SSR', () => {
    const CustomAvatar = styled(Avatar)`
      width: 37px;
    `;
    const CustomHourglass = styled(Hourglass)`
      height: 41px;
    `;
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <>
            {[themes.original, themes.matrix, cssVarTheme].map(theme => (
              <ThemeProvider key={theme.name} theme={theme}>
                <CustomAvatar size={24} square>
                  AB
                </CustomAvatar>
                <CustomHourglass size={21} />
                <Monitor>
                  <Counter size='sm' value={95} />
                </Monitor>
              </ThemeProvider>
            ))}
          </>
        )
      );
      const styles = sheet.getStyleTags();
      expect(html).not.toContain('<style');
      expect(html).not.toContain('data:image/gif');
      expect(styles).not.toContain('--kit95-material:var(--kit95-material)');
      expect(styles).toContain('prefers-reduced-motion');
      expect(styles).toContain('forced-colors');
      expect(styles.match(/data:image\/gif;base64,/g)).toHaveLength(2);
      for (const rule of [
        '--kit95-avatar-size:35px;',
        '--kit95-counter-pixel:2px;',
        'padding-bottom:26px;'
      ]) {
        expect(styles.split(rule)).toHaveLength(2);
      }
      expect(styles.indexOf('width:37px;')).toBeGreaterThan(
        styles.indexOf('width:var(--kit95-avatar-size)')
      );
      expect(styles.indexOf('height:41px;')).toBeGreaterThan(
        styles.indexOf('height:var(--kit95-hourglass-size)')
      );
    } finally {
      sheet.seal();
    }
  });
});
