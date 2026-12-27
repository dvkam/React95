import { createTabsController } from 'kit95/tabs/core';

import { activateOrder } from './order.js';

createTabsController(
  /** @type {HTMLElement} */ (document.querySelector('[role="tablist"]'))
);
activateOrder();
