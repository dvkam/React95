import { themeToCss, themeTokenToCssVar } from './css';
import tokyoDark from './tokyoDark';

const hexToRgb = (hex: string): [number, number, number] => {
  const normalized = hex.replace(/^#/, '');
  const value = Number.parseInt(normalized, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const relativeLuminance = ([r, g, b]: [number, number, number]): number => {
  const toLinear = (channel: number): number => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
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

describe('tokyoDark anchor contrast', () => {
  it('meets WCAG AA contrast for anchor and visited anchor on material and canvas', () => {
    expect(
      contrastRatio(tokyoDark.anchor, tokyoDark.material)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(tokyoDark.anchor, tokyoDark.canvas)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(tokyoDark.anchorVisited, tokyoDark.material)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(tokyoDark.anchorVisited, tokyoDark.canvas)
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('emits updated anchor tokens in generated theme CSS', () => {
    const css = themeToCss(tokyoDark, { includeRoot: false });
    expect(css).toContain(
      `${themeTokenToCssVar('anchor')}: ${tokyoDark.anchor};`
    );
    expect(css).toContain(
      `${themeTokenToCssVar('anchorVisited')}: ${tokyoDark.anchorVisited};`
    );
  });
});
