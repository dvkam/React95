<script setup>
import { enhanceTabs } from 'kit95/tabs/enhance';
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

import { connectEditor, documents } from '../../shared/editor';

const files = ref(documents);
const form = ref();
const edited = ref('');
let disconnect;
onMounted(() => {
  disconnect = connectEditor(
    form.value,
    enhanceTabs,
    () => {
      files.value = files.value.toReversed();
    },
    nextTick
  );
});
onBeforeUnmount(() => disconnect?.());
</script>

<template>
  <form ref="form">
    <div class="kit95-table-frame">
      <table class="kit95-table">
        <caption class="kit95-table-caption">
          <h1>Print order</h1>
        </caption>
        <thead class="kit95-table-head">
          <tr class="kit95-table-row">
            <th class="kit95-table-heading" scope="col">File</th>
            <th class="kit95-table-heading" scope="col">Title</th>
          </tr>
        </thead>
        <tbody class="kit95-table-body">
          <tr v-for="file in files" :key="file.id" class="kit95-table-row">
            <th class="kit95-table-heading" scope="row">{{ file.name }}</th>
            <td class="kit95-table-cell">
              <input
                :id="file.title"
                :name="file.title"
                :aria-label="file.name + ' title'"
                @input="edited = 'Edited ' + file.name + ' title'"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav class="kit95-tabs" aria-label="Print notes">
      <div class="kit95-tab-row">
        <a
          v-for="file in files"
          :key="file.id"
          class="kit95-tab"
          :href="'#' + file.panel"
          :id="file.tab"
          >{{ file.name }}</a
        >
      </div>
    </nav>
    <section
      v-for="file in files"
      :key="file.id"
      class="kit95-tab-body"
      :id="file.panel"
      :aria-labelledby="file.tab"
    >
      <label :for="file.notes">{{ file.name }} notes</label>
      <input
        :id="file.notes"
        :name="file.notes"
        @input="edited = 'Edited ' + file.name + ' notes'"
      />
    </section>
    <p hidden data-order>
      <button
        class="kit95-button"
        type="button"
        aria-keyshortcuts="Control+Enter"
      >
        Reverse order
      </button>
      or press Ctrl+Enter
    </p>
    <output>{{ edited }}</output>
  </form>
</template>
