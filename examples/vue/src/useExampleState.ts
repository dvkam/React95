import { computed, ref } from 'vue';
import { handleTabKeyDown } from 'react95/tabs/keyboard';

export type TabId = 'controls' | 'variants' | 'themes' | 'printer';

export interface TabItem {
  id: TabId;
  label: string;
  row: number;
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
  { id: 'controls', label: 'Controls', row: 0 },
  { id: 'variants', label: 'Flat and disabled', row: 0 },
  { id: 'themes', label: 'Theme tokens', row: 1 },
  { id: 'printer', label: 'Printer (offline)', row: 1, disabled: true }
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

  // Keep the active tab's row at the bottom while preserving stable data-row-index values.
  const orderedRows = computed(() => {
    const activeRow = tabs.find(tab => tab.id === selectedTab.value)?.row ?? 0;
    const rowIndices = [0, 1];
    const ordered = [
      ...rowIndices.filter(index => index !== activeRow),
      activeRow
    ];
    return ordered.map(rowIndex => ({
      rowIndex,
      items: tabs.filter(tab => tab.row === rowIndex)
    }));
  });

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

  function selectTab(id: TabId) {
    selectedTab.value = id;
  }

  return {
    themeNames,
    tokenSwatches,
    selectedTheme,
    selectedTab,
    orderedRows,
    clickCount,
    toggleActive,
    soundEffects,
    showTooltips,
    allOptionsChecked,
    someOptionsChecked,
    flatChecked,
    incrementClickCount,
    toggleRaisedButton,
    toggleAllOptions,
    selectTab,
    handleTabKeyDown
  };
}
