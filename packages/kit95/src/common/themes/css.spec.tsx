import { render } from '@testing-library/react';

import { Button } from '../../../../../internal/renderers/src/Button/Button';
import { injectStyle } from '../../../../../internal/renderers/test/injectStyle';
import {
  THEME_ATTRIBUTE,
  THEME_COLOR_KEYS,
  THEME_CSS_VAR_PREFIX,
  cssVarTheme,
  themeCssVars,
  themeToCss,
  themeToCssVariables,
  themeTokenToCssVar,
  themesToCss
} from './css';
import themes from './index';
import type { Theme } from './types';

import buttonCss from '../../../../../internal/renderers/src/Button/Button.css?inline';
import scrollViewCss from '../../../../../internal/renderers/src/ScrollView/ScrollView.css?raw';

const parseCssBlocks = (cssText: string): Map<string, Map<string, string>> => {
  const blocks = new Map<string, Map<string, string>>();
  const blockPattern = /([^{]+)\{([^}]*)\}/g;
  let match = blockPattern.exec(cssText);

  while (match !== null) {
    const selector = (match[1] ?? '').trim();
    const body = match[2] ?? '';
    const declarations = new Map<string, string>();

    body
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .forEach(line => {
        const colonIndex = line.indexOf(':');
        expect(colonIndex).toBeGreaterThan(0);
        expect(line.endsWith(';')).toBe(true);
        const prop = line.slice(0, colonIndex).trim();
        const value = line.slice(colonIndex + 1, -1).trim();
        declarations.set(prop, value);
      });

    blocks.set(selector, declarations);
    match = blockPattern.exec(cssText);
  }

  return blocks;
};

describe('framework neutral CSS themes', () => {
  const themeEntries = Object.entries(themes);

  it('covers every color token on Theme with unique --kit95- custom properties', () => {
    const originalKeys = Object.keys(themes.original)
      .filter(key => key !== 'name')
      .sort();

    expect([...THEME_COLOR_KEYS].sort()).toEqual(originalKeys);
    expect(THEME_COLOR_KEYS).toHaveLength(30);

    const varNames = THEME_COLOR_KEYS.map(key => themeTokenToCssVar(key));
    expect(new Set(varNames).size).toBe(THEME_COLOR_KEYS.length);

    varNames.forEach(varName => {
      expect(varName.startsWith(THEME_CSS_VAR_PREFIX)).toBe(true);
      expect(varName).toMatch(/^--kit95-[a-z]+(-[a-z]+)*$/);
    });

    THEME_COLOR_KEYS.forEach(key => {
      expect(cssVarTheme[key]).toBe(`var(${themeCssVars[key]})`);
    });
  });

  it('preserves exact token parity for all exported themes in themeToCssVariables and themeToCss', () => {
    expect(themeEntries).toHaveLength(59);

    themeEntries.forEach(([themeKey, theme]) => {
      expect(theme.name).toBe(themeKey);

      const variables = themeToCssVariables(theme);
      expect(Object.keys(variables)).toHaveLength(THEME_COLOR_KEYS.length);

      THEME_COLOR_KEYS.forEach(key => {
        expect(variables[themeCssVars[key]]).toBe(theme[key]);
      });

      const cssText = themeToCss(theme);
      const blocks = parseCssBlocks(cssText);
      const expectedSelector = `:where(:root),\n[${THEME_ATTRIBUTE}="${theme.name}"]`;

      expect(blocks.size).toBe(1);
      const declarations = blocks.get(expectedSelector);
      expect(declarations).toBeDefined();
      expect(declarations?.size).toBe(THEME_COLOR_KEYS.length);

      THEME_COLOR_KEYS.forEach(key => {
        expect(declarations?.get(themeCssVars[key])).toBe(theme[key]);
      });
    });
  });

  it('generates a combined stylesheet for all exported themes with original on :where(:root)', () => {
    const combinedCss = themesToCss(themes);
    const blocks = parseCssBlocks(combinedCss);
    const selectors = Array.from(blocks.keys());

    expect(blocks.size).toBe(themeEntries.length);
    expect(selectors[0]).toBe(
      `:where(:root),\n[${THEME_ATTRIBUTE}="original"]`
    );

    themeEntries.forEach(([themeKey, theme]) => {
      const selector =
        themeKey === 'original'
          ? `:where(:root),\n[${THEME_ATTRIBUTE}="original"]`
          : `[${THEME_ATTRIBUTE}="${theme.name}"]`;
      const declarations = blocks.get(selector);

      expect(declarations).toBeDefined();
      expect(declarations?.size).toBe(THEME_COLOR_KEYS.length);

      THEME_COLOR_KEYS.forEach(key => {
        expect(declarations?.get(themeCssVars[key])).toBe(theme[key]);
      });
    });
  });

  it('supports custom selectors, includeRoot, defaultTheme, and attribute escaping', () => {
    const scopedOnly = themeToCss(themes.tokyoDark, { includeRoot: false });
    expect(scopedOnly.startsWith(`[${THEME_ATTRIBUTE}="tokyoDark"] {`)).toBe(
      true
    );

    const customSelector = themeToCss(themes.original, {
      selector: '.win95-surface'
    });
    expect(customSelector.startsWith('.win95-surface {')).toBe(true);

    const customNameTheme: Theme = {
      ...themes.original,
      name: 'custom "quoted" \\theme'
    };
    const escapedCss = themeToCss(customNameTheme, { includeRoot: false });
    expect(
      escapedCss.startsWith(
        `[${THEME_ATTRIBUTE}="custom \\"quoted\\" \\\\theme"] {`
      )
    ).toBe(true);

    const customDefaultCss = themesToCss(
      { original: themes.original, tokyoDark: themes.tokyoDark },
      { defaultTheme: 'tokyoDark' }
    );
    expect(
      customDefaultCss.startsWith(
        `:where(:root),\n[${THEME_ATTRIBUTE}="tokyoDark"] {`
      )
    ).toBe(true);

    const noDefaultCss = themesToCss(
      { original: themes.original },
      { defaultTheme: 'missing' }
    );
    expect(noDefaultCss.includes(':where(:root)')).toBe(false);
  });

  it('recolors a mounted button when its theme changes', () => {
    const remove = injectStyle(themesToCss(themes) + buttonCss);
    try {
      const view = (name: string) => (
        <div data-kit95-theme={name}>
          <Button>Click</Button>
        </div>
      );
      const { getByRole, rerender } = render(view('original'));
      const button = getByRole('button', { name: 'Click' });
      expect(button).toHaveStyle({ color: themes.original.materialText });
      rerender(view('tokyoDark'));
      expect(button).toHaveStyle({ color: themes.tokyoDark.materialText });
    } finally {
      remove();
    }
  });

  it('colors scrollbar arrow gradients with CSS custom properties', () => {
    expect(scrollViewCss).toContain('linear-gradient(');
    expect(scrollViewCss).toMatch(/var\(--kit95-material-text\b/);
    expect(scrollViewCss).not.toContain('data:image/svg+xml');
  });
});
