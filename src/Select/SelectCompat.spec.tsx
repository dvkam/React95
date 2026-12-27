import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import themes from '../common/themes';
import { cssVarTheme } from '../common/themes/css';
import { Select, SelectNative } from '../index';

describe('Select in the root entry', () => {
  it('collects shared CSS once across custom and native controls and multiple themes', () => {
    const sheet = new ServerStyleSheet();
    try {
      renderToString(
        sheet.collectStyles(
          <>
            {[themes.original, themes.tokyoDark, cssVarTheme].map(theme => (
              <ThemeProvider key={theme.name} theme={theme}>
                <Select />
                <SelectNative />
              </ThemeProvider>
            ))}
          </>
        )
      );
      const css = sheet.getStyleTags();
      expect(css.split('width:30px;')).toHaveLength(2);
      expect(css).toContain(
        `--kit95-hover-background:${themes.tokyoDark.hoverBackground}`
      );
      expect(css).not.toContain('--kit95-canvas:var(--kit95-canvas)');
    } finally {
      sheet.seal();
    }
  });

  it('keeps custom trigger targets and lets styled overrides win', () => {
    const Custom = styled(Select)`
      height: 42px;
    `;
    const { getByRole } = render(
      <ThemeProvider theme={themes.original}>
        <Custom forwardedAs='section' className='month' />
      </ThemeProvider>
    );
    const trigger = getByRole('button');
    expect(trigger.tagName).toBe('SECTION');
    expect(trigger.parentElement).toHaveClass('kit95-select', 'month');
    expect(trigger.parentElement).toHaveStyle({ height: '42px' });
  });
});
