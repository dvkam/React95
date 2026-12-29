import themesMap from '../../packages/kit95/src/common/themes';
import type { Theme } from '../../packages/kit95/src/common/themes/types';

export type { Theme };

export type ThemeKey = keyof typeof themesMap;
export type ThemeCategory = 'Classic' | 'Dark' | 'Light' | 'High Contrast';

export type ThemeEntry = {
  key: ThemeKey;
  label: string;
  category: ThemeCategory;
  featured: boolean;
  theme: Theme;
};

export type ContrastAuditRow = {
  pair: string;
  fgToken: keyof Theme;
  bgToken: keyof Theme;
  fgValue: string;
  bgValue: string;
  ratio: number;
  grade: 'Pass' | 'AAA' | 'AA' | 'AA Large' | 'Fail';
};

export const FEATURED_THEME_KEYS: ThemeKey[] = [
  'original',
  'millenium',
  'tokyoDark',
  'matrix',
  'solarizedDark',
  'highContrast',
  'vaporTeal',
  'rainyDay',
  'rose',
  'spruce',
  'marine',
  'slate'
];

const CLASSIC_KEYS = new Set<ThemeKey>([
  'original',
  'millenium',
  'rainyDay',
  'spruce',
  'marine',
  'slate',
  'rose',
  'windows1',
  'olive',
  'maple',
  'brick',
  'lilac',
  'plum',
  'eggplant',
  'water',
  'coldGray',
  'ash'
]);

const HIGH_CONTRAST_KEYS = new Set<ThemeKey>([
  'highContrast',
  'blackAndWhite',
  'hotdogStand',
  'toner',
  'bee'
]);

function formatThemeLabel(key: string): string {
  const spaced = key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

const NAMED_COLORS: Record<string, [number, number, number]> = {
  black: [0, 0, 0],
  white: [255, 255, 255]
};

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, value));
}

export function parseColorStopsToRgb(
  color: string
): Array<[number, number, number]> {
  const trimmed = color.trim().toLowerCase();
  if (NAMED_COLORS[trimmed]) {
    return [NAMED_COLORS[trimmed]];
  }

  const stops: Array<[number, number, number]> = [];
  const tokenPattern =
    /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*[\d.]+)?\s*\)|\b(?:black|white)\b/g;
  const matches = trimmed.match(tokenPattern) ?? [];

  for (const token of matches) {
    if (NAMED_COLORS[token]) {
      stops.push(NAMED_COLORS[token]);
      continue;
    }
    if (token.startsWith('#')) {
      const hex = token.slice(1);
      if (hex.length === 3) {
        const c0 = hex.charAt(0);
        const c1 = hex.charAt(1);
        const c2 = hex.charAt(2);
        stops.push([
          parseInt(c0 + c0, 16),
          parseInt(c1 + c1, 16),
          parseInt(c2 + c2, 16)
        ]);
      } else if (hex.length === 6) {
        stops.push([
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16)
        ]);
      }
      continue;
    }
    const rgbMatch = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(token);
    if (rgbMatch) {
      stops.push([
        clampChannel(Number(rgbMatch[1])),
        clampChannel(Number(rgbMatch[2])),
        clampChannel(Number(rgbMatch[3]))
      ]);
    }
  }

  return stops;
}

export function parseColorToRgb(
  color: string
): [number, number, number] | null {
  const stops = parseColorStopsToRgb(color);
  return stops[0] ?? null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(fg: string, bg: string): number {
  const fgStops = parseColorStopsToRgb(fg);
  const bgStops = parseColorStopsToRgb(bg);
  if (fgStops.length === 0 || bgStops.length === 0) {
    return 1;
  }
  // The built-in gradients use opaque sRGB stops. Even when both
  // ends pass, text can disappear into a color between them.
  const samples = bgStops.slice();
  for (const [index, end] of bgStops.entries()) {
    const start = bgStops[index - 1];
    if (!start) continue;
    for (let step = 1; step < 256; step++) {
      const t = step / 256;
      samples.push([
        start[0] + (end[0] - start[0]) * t,
        start[1] + (end[1] - start[1]) * t,
        start[2] + (end[2] - start[2]) * t
      ]);
    }
  }
  let minRatio = Infinity;
  for (const fgRgb of fgStops) {
    const l1 = relativeLuminance(fgRgb);
    for (const bgRgb of samples) {
      const l2 = relativeLuminance(bgRgb);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      const ratio = (lighter + 0.05) / (darker + 0.05);
      if (ratio < minRatio) {
        minRatio = ratio;
      }
    }
  }
  return minRatio;
}

function classifyTheme(key: ThemeKey, theme: Theme): ThemeCategory {
  if (HIGH_CONTRAST_KEYS.has(key)) {
    return 'High Contrast';
  }
  if (CLASSIC_KEYS.has(key)) {
    return 'Classic';
  }
  const rgb = parseColorToRgb(theme.material);
  if (rgb && relativeLuminance(rgb) < 0.25) {
    return 'Dark';
  }
  return 'Light';
}

const featuredSet = new Set<ThemeKey>(FEATURED_THEME_KEYS);

export const THEME_ENTRIES: ThemeEntry[] = (
  Object.keys(themesMap) as ThemeKey[]
)
  .map(key => {
    const theme = themesMap[key];
    return {
      key,
      label: formatThemeLabel(key),
      category: classifyTheme(key, theme),
      featured: featuredSet.has(key),
      theme
    };
  })
  .sort((a, b) => {
    const ai = FEATURED_THEME_KEYS.indexOf(a.key);
    const bi = FEATURED_THEME_KEYS.indexOf(b.key);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.label.localeCompare(b.label);
  });

export function getThemeByKey(key: ThemeKey): Theme {
  return themesMap[key];
}

export function getReadableSelectedColors(theme: Theme): {
  bg: string;
  fg: string;
} {
  const candidates: Array<{ bg: string; fg: string }> = [
    { bg: theme.hoverBackground, fg: theme.materialTextInvert },
    { bg: theme.headerBackground, fg: theme.headerText },
    { bg: theme.canvasText, fg: theme.canvas },
    { bg: theme.materialText, fg: theme.material },
    { bg: '#000080', fg: '#ffffff' }
  ];
  for (const pair of candidates) {
    if (getContrastRatio(pair.fg, pair.bg) >= 4.5) {
      return pair;
    }
  }
  return { bg: '#000080', fg: '#ffffff' };
}

export function getReadableSidebarColors(theme: Theme): {
  bg: string;
  fg: string;
} {
  const candidates: Array<{ bg: string; fg: string }> = [
    { bg: theme.canvas, fg: theme.canvasText },
    { bg: theme.material, fg: theme.materialText },
    { bg: '#ffffff', fg: '#000000' }
  ];
  for (const pair of candidates) {
    if (getContrastRatio(pair.fg, pair.bg) >= 4.5) {
      return pair;
    }
  }
  return { bg: '#ffffff', fg: '#000000' };
}

export function getThemeContrastAudit(theme: Theme): ContrastAuditRow[] {
  const pairs: Array<{
    pair: string;
    fgToken: keyof Theme;
    bgToken: keyof Theme;
  }> = [
    {
      pair: 'Material text on material',
      fgToken: 'materialText',
      bgToken: 'material'
    },
    {
      pair: 'Canvas text on canvas',
      fgToken: 'canvasText',
      bgToken: 'canvas'
    },
    { pair: 'Link on material', fgToken: 'anchor', bgToken: 'material' },
    {
      pair: 'Visited link on material',
      fgToken: 'anchorVisited',
      bgToken: 'material'
    },
    { pair: 'Link on canvas', fgToken: 'anchor', bgToken: 'canvas' },
    {
      pair: 'Visited link on canvas',
      fgToken: 'anchorVisited',
      bgToken: 'canvas'
    },
    {
      pair: 'Title in an inactive window',
      fgToken: 'headerNotActiveText',
      bgToken: 'headerNotActiveBackground'
    },
    {
      pair: 'Title in the active window',
      fgToken: 'headerText',
      bgToken: 'headerBackground'
    },
    {
      pair: 'Tree selection against the window',
      fgToken: 'hoverBackground',
      bgToken: 'material'
    },
    {
      pair: 'Active option against the list',
      fgToken: 'hoverBackground',
      bgToken: 'canvas'
    },
    {
      pair: 'Menu and tree selection',
      fgToken: 'materialTextInvert',
      bgToken: 'hoverBackground'
    },
    {
      pair: 'Selected option, date or table row',
      fgToken: 'canvasTextInvert',
      bgToken: 'hoverBackground'
    },
    {
      pair: 'Text on the progress fill',
      fgToken: 'materialTextInvert',
      bgToken: 'progress'
    },
    {
      pair: 'Disabled text on material',
      fgToken: 'materialTextDisabled',
      bgToken: 'material'
    }
  ];

  return pairs.map(({ pair, fgToken, bgToken }) => {
    // Underlined links in split light and dark palettes inherit the parent text.
    const fgValue =
      theme[fgToken] === 'currentColor'
        ? bgToken === 'canvas'
          ? theme.canvasText
          : theme.materialText
        : theme[fgToken];
    const bgValue =
      theme[bgToken] === 'transparent' ? theme.material : theme[bgToken];
    const ratio = getContrastRatio(fgValue, bgValue);
    let grade: ContrastAuditRow['grade'] = 'Fail';
    if (fgToken === 'hoverBackground') {
      grade = ratio >= 3 ? 'Pass' : 'Fail';
    } else if (ratio >= 7) {
      grade = 'AAA';
    } else if (ratio >= 4.5) {
      grade = 'AA';
    } else if (ratio >= 3) {
      grade = 'AA Large';
    }
    return {
      pair,
      fgToken,
      bgToken,
      fgValue,
      bgValue,
      ratio,
      grade
    };
  });
}
