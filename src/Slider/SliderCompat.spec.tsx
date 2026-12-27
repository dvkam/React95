import { fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import themes from '../common/themes';
import { Slider } from '../index';

describe('themed Slider', () => {
  it('keeps form state and focus when the parent theme changes', () => {
    const ref = createRef<HTMLDivElement>();
    const tree = (theme: typeof themes.original) => (
      <ThemeProvider theme={theme}>
        <form>
          <Slider
            as='section'
            className='custom'
            name='gain'
            ref={ref}
            aria-label='Gain'
            defaultValue={5}
          />
          <ThemeProvider theme={themes.matrix}>
            <Slider aria-label='Tone' disabled />
          </ThemeProvider>
        </form>
      </ThemeProvider>
    );
    const { getByRole, rerender } = render(tree(themes.original));
    const input = getByRole('slider', { name: 'Gain' });
    const tone = getByRole('slider', { name: 'Tone' });
    expect(ref.current?.tagName).toBe('SECTION');
    expect(ref.current).toHaveClass('kit95-slider', 'custom');
    expect(tone).toBeDisabled();
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    rerender(tree(themes.redWine));
    expect(input).toHaveFocus();
    expect(input).toHaveValue('6');
    expect(
      getComputedStyle(ref.current as HTMLElement).getPropertyValue(
        '--kit95-material'
      )
    ).toBe(themes.redWine.material.replaceAll(' ', ''));
    expect(
      getComputedStyle(tone.parentElement as HTMLElement).getPropertyValue(
        '--kit95-material'
      )
    ).toBe(themes.matrix.material);
  });

  it('shares one stylesheet across themes and keeps consumer rules last at SSR', () => {
    const Custom = styled(Slider)`
      width: 127px;
    `;
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <>
            {[themes.original, themes.matrix].map(theme => (
              <ThemeProvider theme={theme} key={theme.name}>
                <Custom
                  aria-label='Level'
                  variant='flat'
                  step={0.1}
                  defaultValue={0.5}
                  min={0}
                  max={1}
                />
              </ThemeProvider>
            ))}
          </>
        )
      );
      const styles = sheet.getStyleTags();
      expect(html).not.toContain('<style');
      expect(html).toContain('--kit95-slider-position:50%');
      expect(html).toContain('aria-valuenow="0.5"');
      expect(styles.match(/touch-action:none/g)).toHaveLength(1);
      expect(styles).toContain('--kit95-material:' + themes.matrix.material);
      expect(styles).toContain('forced-colors');
      expect(styles.indexOf('width:127px;')).toBeGreaterThan(
        styles.indexOf('touch-action:none')
      );
    } finally {
      sheet.seal();
    }
  });
});
