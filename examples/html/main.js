import { createTabsController } from 'kit95/tabs/core';

createTabsController(document.querySelector('[role="tablist"]'));

const amount = document.getElementById('amount');
document.getElementById('up').addEventListener('click', () => amount.stepUp());
document
  .getElementById('down')
  .addEventListener('click', () => amount.stepDown());
document
  .querySelector('form')
  .addEventListener('submit', event => event.preventDefault());

for (const group of document.querySelectorAll('main [inert]'))
  group.inert = false;

requestAnimationFrame(() => performance.mark('store-ready'));
