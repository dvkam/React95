import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { ServerStyleSheet, ThemeProvider } from 'styled-components';

import themes from '../common/themes';
import { Progress, ProgressBar as ThemedProgressBar } from '../index';
import { ProgressBar } from './ProgressBar';

describe('ProgressBar', () => {
  it('renders the percentage once and keeps the accessible value precise', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByRole } = render(
      <ProgressBar
        aria-label='Copying'
        className='custom'
        ref={ref}
        value={32.5}
      />
    );
    const bar = getByRole('progressbar', { name: 'Copying' });
    expect(bar).toBe(ref.current);
    expect(bar).toHaveClass('kit95-progress-bar', 'custom');
    expect(bar).toHaveAttribute('aria-valuenow', '32.5');
    expect(bar).toHaveTextContent(/^32\.5%$/);
    expect(bar.style.getPropertyValue('--kit95-progress-value')).toBe('32.5%');
    expect(bar.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it.each([undefined, NaN, Infinity, -Infinity])(
    'omits an unknown value of %s',
    value => {
      const { getByRole } = render(
        <ProgressBar {...(value === undefined ? {} : { value })} />
      );
      const bar = getByRole('progressbar');
      expect(bar).not.toHaveAttribute('aria-valuenow');
      expect(bar.textContent).toBe('');
      expect(bar.style.getPropertyValue('--kit95-progress-value')).toBe('0%');
    }
  );

  it.each([
    [-1, 0],
    [101, 100]
  ])('clamps %i to %i', (value, expected) => {
    const { getByRole } = render(<ProgressBar value={value} />);
    const bar = getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', String(expected));
    expect(bar.textContent).toBe(`${expected}%`);
  });

  it('retains the accessible value when the label is hidden', () => {
    const { getByRole } = render(
      <ProgressBar
        as='section'
        hideValue
        shadow={false}
        value={27}
        style={{ width: 240 }}
      />
    );
    const bar = getByRole('progressbar');
    expect(bar.tagName).toBe('SECTION');
    expect(bar).toHaveAttribute('aria-valuenow', '27');
    expect(bar.textContent).toBe('');
    expect(bar).toHaveAttribute('data-shadow', 'false');
    expect(bar.style.width).toBe('240px');
  });

  it('renders tiles on the server and needs no per-tile nodes or resize listener', () => {
    const tiled = <ProgressBar variant='tile' value={75} />;
    const html = renderToString(tiled);
    expect(html).toContain('--kit95-progress-value:75%');
    expect(html).toContain('data-variant="tile"');
    const listener = vi.spyOn(window, 'addEventListener');
    try {
      const { getByRole, rerender } = render(tiled);
      const bar = getByRole('progressbar');
      expect(bar.textContent).toBe('');
      const track = bar.firstElementChild;
      rerender(
        <ProgressBar variant='tile' value={100} style={{ width: 4000 }} />
      );
      expect(bar.firstElementChild).toBe(track);
      expect(bar.querySelectorAll('*')).toHaveLength(2);
      expect(listener.mock.calls.some(([type]) => type === 'resize')).toBe(
        false
      );
    } finally {
      listener.mockRestore();
    }
  });

  it('keeps the legacy alias and shares static styles across themes on the server', () => {
    expect(Progress).toBe(ThemedProgressBar);
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <>
            {[themes.original, themes.matrix].map(theme => (
              <ThemeProvider key={theme.name} theme={theme}>
                <Progress value={65} />
                <ThemedProgressBar value={24} variant='tile' />
              </ThemeProvider>
            ))}
          </>
        )
      );
      const css = sheet.getStyleTags();
      expect(html).not.toContain('<style');
      expect(css).toContain(`--kit95-progress:${themes.original.progress}`);
      expect(css).toContain(`--kit95-progress:${themes.matrix.progress}`);
      expect(css.split('round(nearest')).toHaveLength(2);
      expect(css).not.toContain('65%');
    } finally {
      sheet.seal();
    }
  });
});
