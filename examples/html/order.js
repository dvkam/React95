export function activateOrder() {
  const amount = /** @type {HTMLInputElement} */ (
    document.getElementById('amount')
  );
  /** @type {HTMLButtonElement} */ (
    document.querySelector('[aria-label="Increment"]')
  ).addEventListener('click', () => amount.stepUp());
  /** @type {HTMLButtonElement} */ (
    document.querySelector('[aria-label="Decrement"]')
  ).addEventListener('click', () => amount.stepDown());
  /** @type {HTMLFormElement} */ (
    document.querySelector('form')
  ).addEventListener('submit', event => event.preventDefault());

  for (const group of document.querySelectorAll('main [inert]'))
    /** @type {HTMLElement} */ (group).inert = false;

  requestAnimationFrame(() => performance.mark('store-ready'));
}
