# Svelte 5 example for React95 Tabs

This example uses Svelte 5, Vite 8, and TypeScript 7.1 with `react95/tabs/svelte` and optional Windows 95 CSS from React95. It does not install `react`, `react-dom`, or `styled-components`.

## Included exports

- `react95/tabs/svelte` (`createSvelteTabs` and `attachSvelteTabs`) for reactive keyed multi-row tabs and attachment-driven tabs over the shared headless core.
- `react95/tabs.css` for optional Windows 95 tab styling, toggled live in the toolbar.
- `react95/themes/all.css` for all 59 themes, switched with `data-react95-theme` on an ancestor element.
- `react95/button.css`, `react95/checkbox.css`, `react95/groupbox.css`, `react95/anchor.css`, and `react95/fonts/ms_sans_serif*.woff2`.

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
