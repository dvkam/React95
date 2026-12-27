# Svelte 5 example for Kit95

This example uses Svelte 5, Vite 8, and TypeScript 7.1 with `kit95/tabs/svelte`, `kit95/number-input/svelte`, and Windows 95 CSS from Kit95. It runs without React.

Tabs and NumberInput apply Kit95 classes by default. Keep the theme and control stylesheet imports. For custom markup without Kit95 classes, pass `styled: false`.

## Included exports

- `kit95/tabs/svelte` (`createSvelteTabs` and `attachSvelteTabs`) for reactive keyed multi-row tabs and attachment-driven tabs.
- `kit95/number-input/svelte` (`createSvelteNumberInput` and `attachSvelteNumberInput`) for reactive and attachment-driven number inputs.
- `kit95/tabs.css` and `kit95/number-input.css` for Windows 95 styling, toggled live in the toolbar.
- `kit95/themes/all.css` for all 59 themes, switched with `data-kit95-theme` on an ancestor element.
- `kit95/button.css`, `kit95/checkbox.css`, `kit95/groupbox.css`, `kit95/anchor.css`, and `kit95/fonts/ms_sans_serif*.woff2`.

## Submitting a controlled NumberInput

The props, action and attachment APIs wait for Svelte to render pending changes before they report a controlled blur. A new edit or reset can cancel the pending notification. Spin buttons still report a step on click.

The browser reads the rendered field when it submits a form. If one handler changes the parent value and calls `form.requestSubmit()` or `new FormData(form)`, use `await tick()` after the assignment. For a synchronous handler, use `flushSync` instead.

```js
import { flushSync } from 'svelte';

let quantity = $state(9);

function submitFive(form) {
  flushSync(() => {
    quantity = 5;
  });
  form.requestSubmit();
}
```

If a reset listener changes the quantity and you submit right after the reset, call `flushSync(() => form.reset())` before `form.requestSubmit()`. This lets the browser restore the native default before Svelte renders the new value. The browser checks constraints before it fires the submit event, so an invalid native default can block submission if it remains in the field.

## Run locally

Build the library at the repository root first so `dist/` exists:

```sh
pnpm run build
```

Then install and run the Svelte example:

```sh
cd examples/svelte
pnpm install
pnpm run dev
```

## Type check and production build

```sh
cd examples/svelte
pnpm run typecheck
pnpm run build
```
