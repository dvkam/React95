import { createSSRApp } from 'vue';

import './controls.css';
import Departments from './Departments.vue';
import { activateOrder } from './order.js';

createSSRApp(Departments).mount('[data-departments]');
activateOrder();
