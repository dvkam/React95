# Solid example for Kit95 Tabs and NumberInput

This example uses Solid 2 (`solid-js` and `@solidjs/web`), Vite 8, and TypeScript 7.1 with the `kit95/tabs/solid` and `kit95/number-input/solid` adapters. It runs without React.

Tabs and NumberInput apply Kit95 classes by default. Keep the theme and control stylesheet imports. For custom markup without Kit95 classes, pass `styled: false`.

## Included exports

- `kit95/tabs/solid` (`createTabs`) for controlled multi-row tabs with keyed row reordering and uncontrolled tabs.
- `kit95/number-input/solid` (`createNumberInput`) for numeric inputs with exact decimal stepping, keyboard support, and native form integration.
- `kit95/tabs.css`, `kit95/number-input.css`, `kit95/button.css`, `kit95/groupbox.css`, and `kit95/themes/all.css` for Windows 95 styling and theme switching.
- `kit95/themes` for the list of 59 theme names.
- `kit95/fonts/ms_sans_serif.woff2` and `kit95/fonts/ms_sans_serif_bold.woff2` for the Windows 95 fonts.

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

## Reading a controlled form

The adapter reads the current signal when the browser submits the form after a reset. For a separate signal change followed by a synchronous submission, call `flush()` from `solid-js` before `form.requestSubmit()` so the input reflects the new value.
