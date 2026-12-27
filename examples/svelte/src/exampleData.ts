export type TabId = 'controls' | 'variants' | 'themes' | 'printer';

export type ExampleTabItem = {
  readonly value: TabId;
  readonly label: string;
  readonly disabled?: boolean;
};

export const themeNames = [
  'original',
  'tokyoDark',
  'millenium',
  'vaporTeal',
  'highContrast',
  'hotdogStand',
  'matrix',
  'rainyDay',
  'solarizedDark',
  'solarizedLight',
  'modernDark',
  'spruce'
] as const;

export type ThemeName = (typeof themeNames)[number];

export const exampleTabs: readonly ExampleTabItem[] = [
  { value: 'controls', label: 'Controls' },
  { value: 'variants', label: 'Action mode' },
  { value: 'themes', label: 'Theme tokens' },
  { value: 'printer', label: 'Printer (offline)', disabled: true }
];

export const tokenSwatches = [
  { name: '--kit95-material', cssVar: 'var(--kit95-material)' },
  {
    name: '--kit95-header-background',
    cssVar: 'var(--kit95-header-background)'
  },
  { name: '--kit95-canvas', cssVar: 'var(--kit95-canvas)' },
  { name: '--kit95-anchor', cssVar: 'var(--kit95-anchor)' },
  {
    name: '--kit95-desktop-background',
    cssVar: 'var(--kit95-desktop-background)'
  },
  {
    name: '--kit95-hover-background',
    cssVar: 'var(--kit95-hover-background)'
  }
] as const;
