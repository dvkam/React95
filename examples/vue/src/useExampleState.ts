import { computed, nextTick, ref } from 'vue';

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
  const initialCount = 4;
  const initialPrecision = 0;
  const evenCount = ref(initialCount);
  const precisionValue = ref(initialPrecision);
  const submittedValues = ref('');

  function resetNumbers() {
    evenCount.value = initialCount;
    precisionValue.value = initialPrecision;
    submittedValues.value = '';
  }

  async function submitNumbers(event: Event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    await nextTick();
    const data = new FormData(form);
    const count = data.get('evenCount');
    const precision = data.get('precision');
    if (typeof count === 'string' && typeof precision === 'string') {
      submittedValues.value = `Submitted ${count} and ${precision}`;
    }
  }

  const flatNumberValue = ref(3);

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
    evenCount,
    precisionValue,
    submittedValues,
    resetNumbers,
    submitNumbers,
    flatNumberValue,
    incrementClickCount,
    toggleRaisedButton,
    toggleAllOptions
  };
}
