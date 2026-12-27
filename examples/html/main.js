import { createTabsController } from 'kit95/tabs/core';

import { activateOrder } from './order.js';

createTabsController(document.querySelector('[role="tablist"]'));
activateOrder();
