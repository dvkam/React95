export function activateOrder() {
  const amount = /** @type {HTMLInputElement} */ (
    document.getElementById('amount')
  );
  // The React server markup disables both buttons until a handler is ready.
  // This form stays native even when React hydrates the department tabs.
  const increment = /** @type {HTMLButtonElement} */ (
    document.querySelector('[aria-label="Increment"]')
  );
  const decrement = /** @type {HTMLButtonElement} */ (
    document.querySelector('[aria-label="Decrement"]')
  );
  increment.addEventListener('click', () => amount.stepUp());
  decrement.addEventListener('click', () => amount.stepDown());
  for (const button of [increment, decrement]) {
    button.disabled = false;
    button.removeAttribute('data-disabled');
  }
  /** @type {HTMLFormElement} */ (
    document.querySelector('form')
  ).addEventListener('submit', event => event.preventDefault());

  for (const group of document.querySelectorAll('main [inert]'))
    /** @type {HTMLElement} */ (group).inert = false;

  requestAnimationFrame(() => performance.mark('store-ready'));
}
