import { computed, ref } from 'vue';

export type TabId = 'controls' | 'variants' | 'themes' | 'printer';

export interface TabItem {
  id: TabId;
  label: string;
  disabled?: boolean;
}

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

export const tabs: readonly TabItem[] = [
  { id: 'controls', label: 'Controls' },
  { id: 'variants', label: 'Flat and disabled' },
  { id: 'themes', label: 'Theme tokens' },
  { id: 'printer', label: 'Printer (offline)', disabled: true }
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

export function useExampleState() {
  const selectedTheme = ref<ThemeName>('original');
  const selectedTab = ref<TabId>('controls');

  const clickCount = ref(0);
  const toggleActive = ref(false);

  const soundEffects = ref(true);
  const showTooltips = ref(false);
  const allOptionsChecked = computed(
    () => soundEffects.value && showTooltips.value
  );
  const someOptionsChecked = computed(
    () => soundEffects.value !== showTooltips.value
  );

  const flatChecked = ref(true);

  function incrementClickCount() {
    clickCount.value += 1;
  }

  function toggleRaisedButton() {
    toggleActive.value = !toggleActive.value;
  }

  function toggleAllOptions(event: Event) {
    const target = event.target as HTMLInputElement;
    soundEffects.value = target.checked;
    showTooltips.value = target.checked;
  }

  return {
    themeNames,
    tabs,
    tokenSwatches,
    selectedTheme,
    selectedTab,
    clickCount,
    toggleActive,
    soundEffects,
    showTooltips,
    allOptionsChecked,
    someOptionsChecked,
    flatChecked,
    incrementClickCount,
    toggleRaisedButton,
    toggleAllOptions
  };
}
