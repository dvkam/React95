import { hydrate } from '@solidjs/web';

import './controls.css';
import { Departments } from './Departments.tsx';
import { activateOrder } from './order.js';

// Hydrate only the list. The native fields may already contain edits.
hydrate(Departments, document.getElementById('departments'));
activateOrder();
