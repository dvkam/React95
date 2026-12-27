<script setup lang="ts">
import { FilterBar } from 'kit95/filter-bar/vue';
import { PresenceGroup } from 'kit95/presence-group/vue';
import { TokenField } from 'kit95/token-field/vue';
import { VersionCompare } from 'kit95/version-compare/vue';
import { computed, ref } from 'vue';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';
import { type Person, roster, search } from '../../shared/people';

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

const alone = ref(false);
const people = ref<Person[]>([]);
const query = ref('');
const presence = computed(() =>
  roster(alone.value, next => {
    alone.value = next;
  })
);
const tokens = computed(() => ({
  value: people.value,
  query: query.value,
  suggestions: search(query.value),
  onChange(next: Person[]) {
    people.value = next;
  },
  onQueryChange(next: string) {
    query.value = next;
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
    <h2>People</h2>
    <PresenceGroup :options="presence" />
    <TokenField :options="tokens" />
  </section>
</template>
