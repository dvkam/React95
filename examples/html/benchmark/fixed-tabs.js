import { handleTabKeyDown } from 'kit95/tabs/core';

import './controls.css';
import { activateOrder } from './order.js';

// This static page has one row with no disabled, hidden or removable tabs.
const list = document.querySelector('[role=tablist]');
const tabs = [...list.querySelectorAll('[role=tab]')];
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    for (const item of tabs) {
      const active = item === tab;
      item.ariaSelected = String(active);
      item.tabIndex = active ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden =
        !active;
    }
    tab.focus();
  });
}
list.addEventListener('keydown', handleTabKeyDown);
activateOrder();
