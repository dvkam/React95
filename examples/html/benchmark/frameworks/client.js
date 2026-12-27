import './controls.css';
import { mountStore } from './mount.jsx';
import { activateOrder } from './order.js';

await mountStore();
activateOrder();
