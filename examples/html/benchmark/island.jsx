import { Tab, Tabs } from 'kit95/tabs';
import { useLayoutEffect, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';

import './controls.css';
import { activateOrder } from '../order.js';
import { departments } from './frameworks/departments.js';

function Departments() {
  const [selected, select] = useState('shoes');
  useLayoutEffect(activateOrder, []);
  /** @param {string} value */
  function change(value) {
    select(value);
    for (const department of departments) {
      document.getElementById(department.panelId).hidden =
        value !== department.value;
    }
  }
  return (
    <Tabs inert aria-label='Departments' value={selected} onChange={change}>
      {departments.map(tab => (
        <Tab
          key={tab.id}
          id={tab.id}
          value={tab.value}
          aria-controls={tab.panelId}
        >
          {tab.label}
        </Tab>
      ))}
    </Tabs>
  );
}

// Hydrate only the tab strip. Native form fields keep edits made before startup.
const list = document.querySelector('[role=tablist]');
const host = document.createElement('div');
list.replaceWith(host);
host.append(list);
hydrateRoot(host, <Departments />, {
  onRecoverableError(error) {
    throw error;
  }
});
