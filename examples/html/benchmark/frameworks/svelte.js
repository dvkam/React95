import { mount } from 'svelte';

import Store from './Store.svelte';

export function mountStore() {
  mount(Store, { target: document.querySelector('main') });
}
