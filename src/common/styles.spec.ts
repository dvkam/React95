import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  insetShadow,
  shadow,
  type BorderStyles as LegacyBorderStyles
} from './index';
import {
  BORDER_CLASS_NAMES,
  BOX_CANVAS_CLASS_NAME,
  BOX_CLASS_NAME,
  DISABLED_TEXT_CLASS_NAME,
  FLAT_BOX_CLASS_NAME,
  FOCUS_OUTLINE_CLASS_NAME,
  FOCUS_VISIBLE_CLASS_NAME,
  HATCHED_CLASS_NAME,
  INSET_SHADOW,
  INSET_SHADOW_CLASS_NAME,
  SCROLLBARS_CLASS_NAME,
  SCROLLBARS_FLAT_CLASS_NAME,
  SHADOW,
  SHADOW_CLASS_NAME,
  getBorderClassName,
  type BorderStyles
} from './styles';
import original from './themes/original';

const currentDir = dirname(fileURLToPath(import.meta.url));
const stylesCss = readFileSync(resolve(currentDir, 'styles.css'), 'utf8');
const stylesTs = readFileSync(resolve(currentDir, 'styles.ts'), 'utf8');

describe('common static CSS styles', () => {
  it('matches legacy shadow constants and BorderStyles union', () => {
    expect(SHADOW).toBe(shadow);
    expect(INSET_SHADOW.replace(/\s+/g, '')).toBe(
      insetShadow.replace(/\s+/g, '')
    );

    const check: LegacyBorderStyles = 'window' satisfies BorderStyles;
    expect(check).toBe('window');
  });

  it('keeps src/common/styles.ts free of styled-components', () => {
    expect(stylesTs).not.toContain('styled-components');
    expect(stylesTs).not.toContain("from './index'");
  });

  it('maps every border style and inversion to the expected static class', () => {
    expect(getBorderClassName()).toBe(BORDER_CLASS_NAMES.button);
    expect(getBorderClassName({ style: 'button', invert: true })).toBe(
      BORDER_CLASS_NAMES.buttonPressed
    );
    expect(getBorderClassName({ style: 'buttonPressed' })).toBe(
      BORDER_CLASS_NAMES.buttonPressed
    );
    expect(getBorderClassName({ style: 'buttonPressed', invert: true })).toBe(
      BORDER_CLASS_NAMES.button
    );
    expect(getBorderClassName({ style: 'buttonThin' })).toBe(
      BORDER_CLASS_NAMES.buttonThin
    );
    expect(getBorderClassName({ style: 'buttonThin', invert: true })).toBe(
      BORDER_CLASS_NAMES.buttonThinPressed
    );
    expect(getBorderClassName({ style: 'buttonThinPressed' })).toBe(
      BORDER_CLASS_NAMES.buttonThinPressed
    );
    expect(
      getBorderClassName({ style: 'buttonThinPressed', invert: true })
    ).toBe(BORDER_CLASS_NAMES.buttonThin);
    expect(getBorderClassName({ style: 'field' })).toBe(
      BORDER_CLASS_NAMES.field
    );
    expect(getBorderClassName({ style: 'field', invert: true })).toBe(
      BORDER_CLASS_NAMES.fieldInverted
    );
    expect(getBorderClassName({ style: 'grouping' })).toBe(
      BORDER_CLASS_NAMES.grouping
    );
    expect(getBorderClassName({ style: 'grouping', invert: true })).toBe(
      BORDER_CLASS_NAMES.groupingInverted
    );
    expect(getBorderClassName({ style: 'status' })).toBe(
      BORDER_CLASS_NAMES.status
    );
    expect(getBorderClassName({ style: 'status', invert: true })).toBe(
      BORDER_CLASS_NAMES.statusInverted
    );
    expect(getBorderClassName({ style: 'window' })).toBe(
      BORDER_CLASS_NAMES.window
    );
    expect(getBorderClassName({ style: 'window', invert: true })).toBe(
      BORDER_CLASS_NAMES.windowInverted
    );
  });

  it('defines plain class selectors for all shared styles in styles.css', () => {
    const expectedClasses = [
      SHADOW_CLASS_NAME,
      INSET_SHADOW_CLASS_NAME,
      DISABLED_TEXT_CLASS_NAME,
      BOX_CLASS_NAME,
      BOX_CANVAS_CLASS_NAME,
      FLAT_BOX_CLASS_NAME,
      FOCUS_OUTLINE_CLASS_NAME,
      FOCUS_VISIBLE_CLASS_NAME,
      HATCHED_CLASS_NAME,
      SCROLLBARS_CLASS_NAME,
      SCROLLBARS_FLAT_CLASS_NAME,
      ...Object.values(BORDER_CLASS_NAMES)
    ];

    for (const className of expectedClasses) {
      expect(stylesCss).toContain(`.${className}`);
    }

    expect(stylesCss).not.toMatch(/^:where\(\.react95-/m);
    expect(stylesCss).not.toMatch(
      /\.react95-scrollbars-flat\s*\)::-webkit-scrollbar-(?:thumb|button)\s*\{[^}]*\bbackground:/
    );
  });

  it('uses original theme fallbacks on --react95-* tokens', () => {
    expect(stylesCss).toContain(
      `var(--react95-material, ${original.material})`
    );
    expect(stylesCss).toContain(
      `var(--react95-material-text, ${original.materialText})`
    );
    expect(stylesCss).toContain(
      `var(--react95-material-text-disabled, ${original.materialTextDisabled})`
    );
    expect(stylesCss).toContain(
      `var(--react95-material-text-disabled-shadow, ${original.materialTextDisabledShadow})`
    );
    expect(stylesCss).toContain(`var(--react95-canvas, ${original.canvas})`);
    expect(stylesCss).toContain(
      `var(--react95-canvas-text, ${original.canvasText})`
    );
    expect(stylesCss).toContain(
      `var(--react95-flat-dark, ${original.flatDark})`
    );
    expect(stylesCss).toContain(
      `var(--react95-flat-light, ${original.flatLight})`
    );
    expect(stylesCss).toContain(
      `var(--react95-border-lightest, ${original.borderLightest})`
    );
    expect(stylesCss).toContain(
      `var(--react95-border-light, ${original.borderLight})`
    );
    expect(stylesCss).toContain(
      `var(--react95-border-dark, ${original.borderDark})`
    );
    expect(stylesCss).toContain(
      `var(--react95-border-darkest, ${original.borderDarkest})`
    );
  });
});
