<script setup>
import { Tab, Tabs } from 'kit95/tabs/vue';
import { ref } from 'vue';

import { departments } from './departments.js';

const selected = ref('shoes');

function change(value) {
  selected.value = value;
  for (const tab of departments) {
    document.getElementById(tab.panelId).hidden = value !== tab.value;
  }
}
</script>

<template>
  <Tabs :value="selected" inert aria-label="Departments" @change="change">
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
</template>
