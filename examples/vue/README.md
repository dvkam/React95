# Vue example for React95 standalone styles

This example uses Vue 3.5, Vite 8, and TypeScript 7.1 with the Vue Tabs adapter (`react95/tabs/vue`) and standalone CSS exports from React95. It does not install `react`, `react-dom`, or `styled-components`.

## Included standalone exports

- `react95/themes/all.css` for all 59 themes, switched with `data-react95-theme` on an ancestor element. Import a single file such as `react95/themes/original.css` if you only need one theme.
- `react95/anchor.css` for `.react95-anchor` and `data-underline="false"`.
- `react95/button.css` for `.react95-button`, `data-variant`, `data-size`, `data-primary`, `data-active`, `data-square`, and `:disabled`.
- `react95/checkbox.css` for `.react95-checkbox`, `.react95-checkbox__input`, `.react95-checkbox__box`, `.react95-checkbox__label`, `data-variant="flat"`, `:indeterminate`, and `:disabled`.
- `react95/groupbox.css` for `.react95-groupbox`, `<legend>`, `data-variant="flat"`, and `:disabled`.
- `react95/tabs/vue` (`Tabs`, `Tab`, `TabBody`, `useTabs`) and `react95/tabs.css` for single-row and multi-row tabs backed by the shared headless core (`react95/tabs/core`).
- `react95/fonts/ms_sans_serif.woff2` and `react95/fonts/ms_sans_serif_bold.woff2` for the Windows 95 font files.

## Run locally

Build the library at the repository root first so `dist/` exists:

```sh
pnpm run build
```

Then install and run the Vue example:

```sh
cd examples/vue
pnpm install
pnpm run dev
```

## Type check and production build

```sh
cd examples/vue
pnpm run typecheck
pnpm run build
```

`pnpm run typecheck` runs `tsc --noEmit` with TypeScript 7.1 over the `.ts` files, including `src/useExampleState.ts` where the typed state, computed values, and handlers live. Plain `tsc` does not parse `.vue` files, so template expressions and the `<script setup>` wiring in `src/App.vue` are not type-checked yet. `vue-tsc` 3.4 depends on `@volar/typescript` (`typescript <7`) and fails on `typescript/lib/tsc` under TypeScript 7.1.
