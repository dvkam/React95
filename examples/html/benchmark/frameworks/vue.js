import { createApp } from 'vue';

import Store from './Store.vue';

export function mountStore() {
  createApp(Store).mount('main');
}
