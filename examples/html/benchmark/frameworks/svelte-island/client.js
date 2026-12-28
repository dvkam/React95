import { hydrate } from 'svelte';

import './controls.css';
import Departments from './Departments.svelte';
import { activateOrder } from './order.js';

hydrate(Departments, {
  target: document.querySelector('[data-departments]'),
  recover: false
});
activateOrder();
