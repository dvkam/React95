import { themeToCss, themeTokenToCssVar } from './css';
import highContrast from './highContrast';
import original from './original';
import tokyoDark from './tokyoDark';

const hexToRgb = (hex: string): [number, number, number] => {
  const normalized = hex.replace(/^#/, '');
  const value = Number.parseInt(normalized, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const relativeLuminance = ([r, g, b]: [number, number, number]): number => {
  const toLinear = (channel: number): number => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
};

const contrastRatio = (foreground: string, background: string): number => {
  const l1 = relativeLuminance(hexToRgb(foreground));
  const l2 = relativeLuminance(hexToRgb(background));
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
