import { bootstrapApplication } from '@angular/platform-browser';

import './controls.css';
import { Departments, hydration } from './mount.jsx';
import { activateOrder } from './order.js';

await bootstrapApplication(Departments, { providers: [hydration] });
activateOrder();
