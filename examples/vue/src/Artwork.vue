<script setup lang="ts">
import { FilterBar } from 'kit95/filter-bar/vue';
import { NumberInput } from 'kit95/number-input/vue';
import { PresenceGroup } from 'kit95/presence-group/vue';
import { Tab, TabBody, Tabs } from 'kit95/tabs/vue';
import { TokenField } from 'kit95/token-field/vue';
import { VersionCompare } from 'kit95/version-compare/vue';
import { computed, ref } from 'vue';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';
import { type Person, roster, search } from '../../shared/people';
import { copies, printTabs } from '../../shared/print';

const tab = ref('general');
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
    <h2>Print settings</h2>
    <Tabs v-model="tab" aria-label="Print settings">
      <Tab
        v-for="item in printTabs"
        :key="item.value"
        :value="item.value"
        :id="`tab-${item.value}`"
        :panel-id="`panel-${item.value}`"
        :disabled="item.disabled"
      >
        {{ item.label }}
      </Tab>
    </Tabs>
    <TabBody
      v-for="item in printTabs"
      :key="item.value"
      :id="`panel-${item.value}`"
      :tab-id="`tab-${item.value}`"
      :selected="tab === item.value"
      tabindex="0"
    >
      {{ item.panel }}
    </TabBody>
    <form class="copies" method="dialog">
      <label for="copies">Copies</label>
      <NumberInput v-bind="copies" />
      <button type="reset" class="kit95-button">Reset</button>
    </form>
  </section>
</template>
