<script setup lang="ts">
import { NumberInput } from 'kit95/number-input/vue';
import { Tab, TabBody, Tabs } from 'kit95/tabs/vue';

import { useExampleState } from './useExampleState';

const {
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
} = useExampleState();
</script>

<template>
  <div class="desktop" :data-kit95-theme="selectedTheme">
    <main class="shell">
      <header class="titlebar">
        <h1>Kit95 Standalone Styles (Vue 3)</h1>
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
        <Tabs
          v-model="selectedTab"
          :rows="2"
          aria-label="Kit95 standalone style examples"
        >
          <Tab
            v-for="tab in tabs"
            :id="`tab-${tab.id}`"
            :key="tab.id"
            :value="tab.id"
            :disabled="tab.disabled"
            aria-controls="example-tabpanel"
          >
            {{ tab.label }}
          </Tab>
        </Tabs>

        <TabBody
          id="example-tabpanel"
          role="tabpanel"
          :aria-labelledby="`tab-${selectedTab}`"
          tabindex="0"
        >
          <div v-if="selectedTab === 'controls'" class="stack">
            <fieldset class="kit95-groupbox">
              <legend>Buttons</legend>
              <div class="row">
                <button
                  type="button"
                  class="kit95-button"
                  data-primary=""
                  @click="incrementClickCount"
                >
                  Clicked {{ clickCount }} times
                </button>
                <button
                  type="button"
                  class="kit95-button"
                  data-variant="raised"
                  :data-active="toggleActive ? '' : undefined"
                  :aria-pressed="toggleActive"
                  @click="toggleRaisedButton"
                >
                  Toggle ({{ toggleActive ? 'On' : 'Off' }})
                </button>
                <button type="button" class="kit95-button" data-size="sm">
                  Small
                </button>
                <button type="button" class="kit95-button" data-size="lg">
                  Large
                </button>
                <button
                  type="button"
                  class="kit95-button"
                  data-square=""
                  aria-label="Square button"
                >
                  ?
                </button>
              </div>
            </fieldset>

            <fieldset class="kit95-groupbox">
              <legend>Checkboxes</legend>
              <div class="checkbox-list">
                <label class="kit95-checkbox">
                  <input
                    class="kit95-checkbox__input"
                    type="checkbox"
                    :checked="allOptionsChecked"
                    :indeterminate="someOptionsChecked"
                    :data-indeterminate="
                      someOptionsChecked ? 'true' : undefined
                    "
                    @change="toggleAllOptions"
                  />
                  <span class="kit95-checkbox__box" aria-hidden="true" />
                  <span class="kit95-checkbox__label">
                    Enable all desktop options
                  </span>
                </label>

                <label class="kit95-checkbox">
                  <input
                    v-model="soundEffects"
                    class="kit95-checkbox__input"
                    type="checkbox"
                  />
                  <span class="kit95-checkbox__box" aria-hidden="true" />
                  <span class="kit95-checkbox__label">Sound effects</span>
                </label>

                <label class="kit95-checkbox">
                  <input
                    v-model="showTooltips"
                    class="kit95-checkbox__input"
                    type="checkbox"
                  />
                  <span class="kit95-checkbox__box" aria-hidden="true" />
                  <span class="kit95-checkbox__label">Show tooltips</span>
                </label>
              </div>
            </fieldset>

            <form @submit.prevent="submitNumbers" @reset="resetNumbers">
              <fieldset class="kit95-groupbox">
                <legend>Number inputs</legend>
                <div class="row">
                  <div class="row">
                    <label for="vue-even-count">Even (0–5, step 2)</label>
                    <NumberInput
                      id="vue-even-count"
                      v-model="evenCount"
                      name="evenCount"
                      :min="0"
                      :max="5"
                      :step="2"
                      :width="130"
                    />
                  </div>
                  <div class="row">
                    <label for="vue-precision">Precision (0.001)</label>
                    <NumberInput
                      id="vue-precision"
                      v-model="precisionValue"
                      name="precision"
                      :step="0.001"
                      :width="130"
                    />
                  </div>
                </div>
                <p class="note">
                  Values: even={{ evenCount }}, precision={{ precisionValue }}
                </p>
                <div class="row">
                  <button class="kit95-button" type="submit">
                    Submit values
                  </button>
                  <button class="kit95-button" type="reset">Reset</button>
                  <output>{{ submittedValues }}</output>
                </div>
              </fieldset>
            </form>

            <fieldset class="kit95-groupbox">
              <legend>Anchors</legend>
              <div class="row">
                <a
                  class="kit95-anchor"
                  href="https://github.com/dvkam/React95"
                  target="_blank"
                  rel="noreferrer"
                >
                  Kit95 fork repository
                </a>
                <a
                  class="kit95-anchor"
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
              <fieldset class="kit95-groupbox" data-variant="flat">
                <legend>Flat controls</legend>
                <div class="stack">
                  <div class="row">
                    <button
                      type="button"
                      class="kit95-button"
                      data-variant="flat"
                      data-primary=""
                    >
                      Flat primary
                    </button>
                    <button
                      type="button"
                      class="kit95-button"
                      data-variant="flat"
                      disabled
                    >
                      Flat disabled
                    </button>
                  </div>
                  <label class="kit95-checkbox" data-variant="flat">
                    <input
                      v-model="flatChecked"
                      class="kit95-checkbox__input"
                      type="checkbox"
                    />
                    <span class="kit95-checkbox__box" aria-hidden="true" />
                    <span class="kit95-checkbox__label">Flat checkbox</span>
                  </label>
                  <div class="row">
                    <label for="vue-flat-number">Flat number input</label>
                    <NumberInput
                      id="vue-flat-number"
                      v-model="flatNumberValue"
                      variant="flat"
                      :min="0"
                      :max="10"
                      :width="130"
                    />
                  </div>
                </div>
              </fieldset>
            </div>

            <fieldset class="kit95-groupbox">
              <legend>Toolbar and disabled controls</legend>
              <div class="row">
                <button type="button" class="kit95-button" data-variant="thin">
                  Thin
                </button>
                <button type="button" class="kit95-button" data-variant="menu">
                  Menu
                </button>
                <button type="button" class="kit95-button" disabled>
                  Disabled button
                </button>
              </div>
              <div class="checkbox-list">
                <label class="kit95-checkbox" data-disabled="">
                  <input
                    class="kit95-checkbox__input"
                    type="checkbox"
                    checked
                    disabled
                  />
                  <span class="kit95-checkbox__box" aria-hidden="true" />
                  <span class="kit95-checkbox__label"> Disabled checked </span>
                </label>
                <div class="row">
                  <NumberInput
                    :default-value="10"
                    read-only
                    aria-label="Read-only number input"
                    :width="130"
                  />
                  <NumberInput
                    :default-value="5"
                    disabled
                    aria-label="Disabled number input"
                    :width="130"
                  />
                </div>
              </div>
            </fieldset>

            <fieldset class="kit95-groupbox" disabled>
              <legend>Disabled group box</legend>
              <p class="note">
                Native disabled state dims the fieldset and legend text.
              </p>
            </fieldset>
          </div>

          <div v-else class="stack">
            <p class="note">
              Active theme: <code>{{ selectedTheme }}</code>. Switch themes with
              <code>data-kit95-theme</code> on any ancestor element.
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
        </TabBody>
      </section>
    </main>
  </div>
</template>
