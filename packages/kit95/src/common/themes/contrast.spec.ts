import { themeToCss, themeTokenToCssVar } from './css';
import highContrast from './highContrast';
import themes from './index';
import original from './original';
import tokyoDark from './tokyoDark';

function rgb(color: string): [number, number, number] {
  if (color === 'black') return [0, 0, 0];
  const channels = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(color);
  if (channels) {
    // CSS clamps out-of-range sRGB channels before painting.
    const clamp = (n: string | undefined) => Math.min(255, Number(n));
    return [clamp(channels[1]), clamp(channels[2]), clamp(channels[3])];
  }
  if (!/^#([\da-f]{3}|[\da-f]{6})$/i.test(color))
    throw new Error('Unsupported theme color ' + color);
  const hex = color.slice(1);
  const value = Number.parseInt(
    hex.length === 3 ? hex.replace(/./g, '$&$&') : hex,
    16
  );
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

const relativeLuminance = ([r, g, b]: [number, number, number]): number => {
  const toLinear = (channel: number): number => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
};

const contrastRatio = (foreground: string, background: string): number => {
  const l1 = relativeLuminance(rgb(foreground));
  const l2 = relativeLuminance(rgb(background));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
};

describe.each([original, tokyoDark, highContrast])('$name links', theme => {
  it.each(['material', 'canvas'] as const)(
    'has readable links on %s',
    background => {
      const minimum = theme === highContrast ? 7 : 4.5;
      for (const link of [theme.anchor, theme.anchorVisited]) {
        expect(contrastRatio(link, theme[background])).toBeGreaterThanOrEqual(
          minimum
        );
      }
    }
  );

  it('exports both link colors to CSS', () => {
    const css = themeToCss(theme, { includeRoot: false });
    for (const token of ['anchor', 'anchorVisited'] as const) {
      expect(css).toContain(`${themeTokenToCssVar(token)}: ${theme[token]};`);
    }
  });
});

describe.each(Object.values(themes))('$name selection', theme => {
  it('separates selected rows from both the tree and the list', () => {
    for (const surface of [theme.material, theme.canvas]) {
      expect(
        contrastRatio(theme.hoverBackground, surface)
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps the mark and text legible as focus moves', () => {
    // Select keeps the committed choice on the canvas when another option is active.
    expect(
      contrastRatio(theme.canvasText, theme.canvas)
    ).toBeGreaterThanOrEqual(4.5);
    for (const ink of [theme.canvasTextInvert, theme.materialTextInvert]) {
      expect(contrastRatio(ink, theme.hoverBackground)).toBeGreaterThanOrEqual(
        4.5
      );
    }
    expect(
      contrastRatio(theme.focusSecondary, theme.hoverBackground)
    ).toBeGreaterThanOrEqual(3);
  });
});
