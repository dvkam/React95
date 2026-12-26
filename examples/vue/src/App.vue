<script setup lang="ts">
import { computed, ref } from 'vue';
import { handleTabKeyDown } from 'react95/tabs/keyboard';

type TabId = 'controls' | 'variants' | 'themes' | 'printer';

interface TabItem {
  id: TabId;
  label: string;
  row: number;
  disabled?: boolean;
}

const themeNames = [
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

const selectedTheme = ref<(typeof themeNames)[number]>('original');

const tabs: readonly TabItem[] = [
  { id: 'controls', label: 'Controls', row: 0 },
  { id: 'variants', label: 'Flat and disabled', row: 0 },
  { id: 'themes', label: 'Theme tokens', row: 1 },
  { id: 'printer', label: 'Printer (offline)', row: 1, disabled: true }
];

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

function toggleAllOptions(event: Event) {
  const target = event.target as HTMLInputElement;
  soundEffects.value = target.checked;
  showTooltips.value = target.checked;
}

const flatChecked = ref(true);

const tokenSwatches = [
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

function selectTab(id: TabId) {
  selectedTab.value = id;
}
</script>

<template>
  <div class="desktop" :data-react95-theme="selectedTheme">
    <main class="shell">
      <header class="titlebar">
        <h1>React95 Standalone Styles (Vue 3)</h1>
        <label class="theme-picker">
          <span>Theme</span>
          <select v-model="selectedTheme" aria-label="Theme">
            <option v-for="name in themeNames" :key="name" :value="name">
              {{ name }}
            </option>
          </select>
        </label>
      </header>

      <section class="content">
        <div
          class="react95-tabs"
          role="tablist"
          aria-label="React95 standalone style examples"
          data-multi-row="true"
          @keydown="handleTabKeyDown"
        >
          <div
            v-for="row in orderedRows"
            :key="row.rowIndex"
            class="react95-tab-row"
            :data-row-index="row.rowIndex"
          >
            <button
              v-for="tab in row.items"
              :id="`tab-${tab.id}`"
              :key="tab.id"
              type="button"
              class="react95-tab"
              role="tab"
              :aria-selected="selectedTab === tab.id ? 'true' : 'false'"
              :aria-controls="`panel-${tab.id}`"
              :tabindex="selectedTab === tab.id ? 0 : -1"
              :disabled="tab.disabled"
              @click="selectTab(tab.id)"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div
          :id="`panel-${selectedTab}`"
          class="react95-tab-body"
          role="tabpanel"
          :aria-labelledby="`tab-${selectedTab}`"
          tabindex="0"
        >
          <div v-if="selectedTab === 'controls'" class="stack">
            <fieldset class="react95-groupbox">
              <legend>Buttons</legend>
              <div class="row">
                <button
                  type="button"
                  class="react95-button"
                  data-primary=""
                  @click="clickCount += 1"
                >
                  Clicked {{ clickCount }} times
                </button>
                <button
                  type="button"
                  class="react95-button"
                  data-variant="raised"
                  :data-active="toggleActive ? '' : undefined"
                  :aria-pressed="toggleActive"
                  @click="toggleActive = !toggleActive"
                >
                  Toggle ({{ toggleActive ? 'On' : 'Off' }})
                </button>
                <button type="button" class="react95-button" data-size="sm">
                  Small
                </button>
                <button type="button" class="react95-button" data-size="lg">
                  Large
                </button>
                <button
                  type="button"
                  class="react95-button"
                  data-square=""
                  aria-label="Square button"
                >
                  ?
                </button>
              </div>
            </fieldset>

            <fieldset class="react95-groupbox">
              <legend>Checkboxes</legend>
              <div class="checkbox-list">
                <label class="react95-checkbox">
                  <input
                    class="react95-checkbox__input"
                    type="checkbox"
                    :checked="allOptionsChecked"
                    :indeterminate="someOptionsChecked"
                    :data-indeterminate="
                      someOptionsChecked ? 'true' : undefined
                    "
                    @change="toggleAllOptions"
                  />
                  <span class="react95-checkbox__box" aria-hidden="true" />
                  <span class="react95-checkbox__label">
                    Enable all desktop options
                  </span>
                </label>

                <label class="react95-checkbox">
                  <input
                    v-model="soundEffects"
                    class="react95-checkbox__input"
                    type="checkbox"
                  />
                  <span class="react95-checkbox__box" aria-hidden="true" />
                  <span class="react95-checkbox__label">Sound effects</span>
                </label>

                <label class="react95-checkbox">
                  <input
                    v-model="showTooltips"
                    class="react95-checkbox__input"
                    type="checkbox"
                  />
                  <span class="react95-checkbox__box" aria-hidden="true" />
                  <span class="react95-checkbox__label">Show tooltips</span>
                </label>
              </div>
            </fieldset>

            <fieldset class="react95-groupbox">
              <legend>Anchors</legend>
              <div class="row">
                <a
                  class="react95-anchor"
                  href="https://github.com/dvkam/React95"
                  target="_blank"
                  rel="noreferrer"
                >
                  React95 fork repository
                </a>
                <a
                  class="react95-anchor"
                  data-underline="false"
                  href="https://vuejs.org/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Vue documentation (no underline)
                </a>
              </div>
            </fieldset>
          </div>

          <div v-else-if="selectedTab === 'variants'" class="stack">
            <div class="flat-surface">
              <fieldset class="react95-groupbox" data-variant="flat">
                <legend>Flat controls</legend>
                <div class="stack">
                  <div class="row">
                    <button
                      type="button"
                      class="react95-button"
                      data-variant="flat"
                      data-primary=""
                    >
                      Flat primary
                    </button>
                    <button
                      type="button"
                      class="react95-button"
                      data-variant="flat"
                      disabled
                    >
                      Flat disabled
                    </button>
                  </div>
                  <label class="react95-checkbox" data-variant="flat">
                    <input
                      v-model="flatChecked"
                      class="react95-checkbox__input"
                      type="checkbox"
                    />
                    <span class="react95-checkbox__box" aria-hidden="true" />
                    <span class="react95-checkbox__label">Flat checkbox</span>
                  </label>
                </div>
              </fieldset>
            </div>

            <fieldset class="react95-groupbox">
              <legend>Toolbar and disabled controls</legend>
              <div class="row">
                <button
                  type="button"
                  class="react95-button"
                  data-variant="thin"
                >
                  Thin
                </button>
                <button
                  type="button"
                  class="react95-button"
                  data-variant="menu"
                >
                  Menu
                </button>
                <button type="button" class="react95-button" disabled>
                  Disabled button
                </button>
              </div>
              <div class="checkbox-list">
                <label class="react95-checkbox" data-disabled="">
                  <input
                    class="react95-checkbox__input"
                    type="checkbox"
                    checked
                    disabled
                  />
                  <span class="react95-checkbox__box" aria-hidden="true" />
                  <span class="react95-checkbox__label">
                    Disabled checked
                  </span>
                </label>
              </div>
            </fieldset>

            <fieldset class="react95-groupbox" disabled>
              <legend>Disabled group box</legend>
              <p class="note">
                Native disabled state dims the fieldset and legend text.
              </p>
            </fieldset>
          </div>

          <div v-else class="stack">
            <p class="note">
              Active theme: <code>{{ selectedTheme }}</code>. Switch themes with
              <code>data-react95-theme</code> on any ancestor element.
            </p>
            <div class="token-grid">
              <div
                v-for="token in tokenSwatches"
                :key="token.name"
                class="token-swatch"
              >
                <span
                  class="swatch-box"
                  :style="{ background: token.cssVar }"
                />
                <span>{{ token.name }}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>
