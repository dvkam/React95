<script setup>
import { Tab, TabBody, Tabs } from 'kit95/tabs/vue';
import { ref } from 'vue';

import { departments } from './departments.js';

const selected = ref('shoes');
</script>

<template>
  <div class="kit95-window">
    <h1 class="kit95-window-header">store.exe</h1>
    <div class="kit95-window-content">
      <Tabs v-model="selected" aria-label="Departments">
        <Tab
          v-for="tab in departments"
          :key="tab.id"
          :id="tab.id"
          :value="tab.value"
          :aria-controls="tab.panelId"
        >
          {{ tab.label }}
        </Tab>
      </Tabs>
      <TabBody
        v-for="tab in departments"
        :key="tab.id"
        :id="tab.panelId"
        role="tabpanel"
        :aria-labelledby="tab.id"
        :tabindex="tab.text ? 0 : undefined"
        :hidden="tab.value !== selected"
      >
        <template v-if="tab.text">{{ tab.text }}</template>
        <template v-else><form></form></template>
      </TabBody>
    </div>
  </div>
</template>
