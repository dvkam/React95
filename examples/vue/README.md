# Vue example for Kit95 standalone styles

This example uses Vue 3.5, Vite 8, and TypeScript 7.1 with the Vue Tabs (`kit95/tabs/vue`) and NumberInput (`kit95/number-input/vue`) adapters plus standalone CSS exports from Kit95. It runs without React.

Tabs and NumberInput apply Kit95 classes by default. Keep the theme and control stylesheet imports. For custom markup without Kit95 classes, pass `styled: false`.

## Included standalone exports

- `kit95/themes/all.css` for all 59 themes, switched with `data-kit95-theme` on an ancestor element. Import a single file such as `kit95/themes/original.css` if you only need one theme.
- `kit95/anchor.css` for `.kit95-anchor` and `data-underline="false"`.
- `kit95/button.css` for `.kit95-button`, `data-variant`, `data-size`, `data-primary`, `data-active`, `data-square`, and `:disabled`.
- `kit95/checkbox.css` for `.kit95-checkbox`, `.kit95-checkbox__input`, `.kit95-checkbox__box`, `.kit95-checkbox__label`, `data-variant="flat"`, `:indeterminate`, and `:disabled`.
- `kit95/groupbox.css` for `.kit95-groupbox`, `<legend>`, `data-variant="flat"`, and `:disabled`.
- `kit95/number-input/vue` (`NumberInput`, `useNumberInput`) and `kit95/number-input.css` for numeric spin-button inputs with shared behavior (`kit95/number-input/core`).
- `kit95/tabs/vue` (`Tabs`, `Tab`, `TabBody`, `useTabs`) and `kit95/tabs.css` for single-row and multi-row tabs with shared behavior (`kit95/tabs/core`).
- `kit95/fonts/ms_sans_serif.woff2` and `kit95/fonts/ms_sans_serif_bold.woff2` for the Windows 95 font files.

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
pnpm run typecheck:templates
pnpm run build
```

`pnpm run typecheck` runs plain `tsc --noEmit` with TypeScript 7.1 over the `.ts` files, including `src/useExampleState.ts`, without enabling external code execution.

`pnpm run typecheck:templates` runs an experimental pilot of `@vue/content-mapper` via `tsconfig.mapper.json` with `--runExternalCode` to type-check `.vue` templates and `<script setup>` blocks. The mapper configuration stays separate from `tsconfig.json` so root Oxlint keeps passing without repository-wide external code execution, and the check runs in advisory CI until the alpha mapper proves reliable. `vue-tsc` 3.4 depends on `@volar/typescript` (`typescript <7`) and fails on `typescript/lib/tsc` under TypeScript 7.1.

## Submitting a controlled number

Vue updates the input after the current handler returns. A synchronous `FormData` read can still see the previous value. Wait for Vue to render before reading or submitting the form, including when a reset listener changes the model.

```ts
import { nextTick, type Ref } from 'vue';

async function submitQuantity(form: HTMLFormElement, quantity: Ref<number>) {
  quantity.value = 5;
  await nextTick();
  form.requestSubmit();
}
```
