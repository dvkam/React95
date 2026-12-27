import { createTabsController } from 'kit95/tabs/core';

createTabsController(document.querySelector('[role="tablist"]'));

const amount = document.getElementById('amount');
document
  .querySelector('[aria-label="Increment"]')
  .addEventListener('click', () => amount.stepUp());
document
  .querySelector('[aria-label="Decrement"]')
  .addEventListener('click', () => amount.stepDown());
document
  .querySelector('form')
  .addEventListener('submit', event => event.preventDefault());

for (const group of document.querySelectorAll('main [inert]'))
  group.inert = false;

requestAnimationFrame(() => performance.mark('store-ready'));
