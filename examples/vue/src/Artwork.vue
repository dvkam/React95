<script setup lang="ts">
import { FilterBar } from 'kit95/filter-bar/vue';
import { VersionCompare } from 'kit95/version-compare/vue';
import { computed, ref } from 'vue';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';

const visible = ref(true);
const owner = ref('Me');
const reveal = ref(50);
const filters = computed(() =>
  fileFilters(owner.value, next => {
    owner.value = next;
  })
);
const preview = computed(() => ({
  ...revisions,
  reveal: reveal.value,
  onRevealChange(next: number) {
    reveal.value = next;
  }
}));
</script>

<template>
  <button class="kit95-button" type="button" @click="visible = !visible">
    {{ visible ? 'Hide controls' : 'Show controls' }}
  </button>
  <section v-if="visible">
    <h2>Files</h2>
    <FilterBar :options="filters" />
    <p class="files">{{ fileNames(owner) }}</p>
    <h2>Pinned preview of ticket.svg</h2>
    <VersionCompare :options="preview" />
  </section>
</template>
