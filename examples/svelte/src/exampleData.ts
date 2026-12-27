import type { TabDescriptor } from 'react95/tabs/svelte';

export type TabId = 'controls' | 'variants' | 'themes' | 'printer';

export type ExampleTabItem = TabDescriptor<TabId> & {
  readonly label: string;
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
  { name: '--react95-material', cssVar: 'var(--react95-material)' },
  {
    name: '--react95-header-background',
    cssVar: 'var(--react95-header-background)'
  },
  { name: '--react95-canvas', cssVar: 'var(--react95-canvas)' },
  { name: '--react95-anchor', cssVar: 'var(--react95-anchor)' },
  {
    name: '--react95-desktop-background',
    cssVar: 'var(--react95-desktop-background)'
  },
  {
    name: '--react95-hover-background',
    cssVar: 'var(--react95-hover-background)'
  }
] as const;
