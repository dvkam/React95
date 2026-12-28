import { render } from 'svelte/server';

import App from './App.svelte';

export const html = (await render(App)).body;
