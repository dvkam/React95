# Svelte 5 example for Kit95

This example uses Svelte 5, Vite 8, and TypeScript 7.1 with `kit95/tabs/svelte`, `kit95/number-input/svelte`, and optional Windows 95 CSS from Kit95. It does not install `react`, `react-dom`, or `styled-components`.

## Included exports

- `kit95/tabs/svelte` (`createSvelteTabs` and `attachSvelteTabs`) for reactive keyed multi-row tabs and attachment-driven tabs over the shared headless core.
- `kit95/number-input/svelte` (`createSvelteNumberInput` and `attachSvelteNumberInput`) for reactive and attachment-driven number inputs over the shared headless core.
- `kit95/tabs.css` and `kit95/number-input.css` for optional Windows 95 styling, toggled live in the toolbar.
- `kit95/themes/all.css` for all 59 themes, switched with `data-kit95-theme` on an ancestor element.
- `kit95/button.css`, `kit95/checkbox.css`, `kit95/groupbox.css`, `kit95/anchor.css`, and `kit95/fonts/ms_sans_serif*.woff2`.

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
