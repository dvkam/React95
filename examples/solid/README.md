# Solid example for React95 Tabs

This example uses Solid 2 (`solid-js` and `@solidjs/web`), Vite 8, and TypeScript 7.1 with the `react95/tabs/solid` adapter. It does not install `react`, `react-dom`, or `styled-components`.

## Included exports

- `react95/tabs/solid` (`createTabs`) for controlled multi-row tabs with keyed row reordering and uncontrolled headless tabs.
- `react95/tabs.css`, `react95/button.css`, `react95/groupbox.css`, and `react95/themes/all.css` for optional Windows 95 styling and theme switching.
- `react95/themes` for the list of 59 theme names.
- `react95/fonts/ms_sans_serif.woff2` and `react95/fonts/ms_sans_serif_bold.woff2` for the Windows 95 fonts.

## Run locally

Build the library at the repository root first so `dist/` exists:

```sh
pnpm run build
```

Then install and run the Solid example:

```sh
cd examples/solid
pnpm install
pnpm run dev
```

## Type check and production build

```sh
cd examples/solid
pnpm run typecheck
pnpm run build
```
