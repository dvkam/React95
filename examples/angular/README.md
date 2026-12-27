# Angular 22 adapters and standalone CSS example

This example uses the `kit95/tabs/angular` and `kit95/number-input/angular` signal adapters over the headless cores and static Kit95 stylesheets in an Angular 22 zoneless standalone app without installing `react`, `react-dom`, or `styled-components`.

## What it uses from `kit95`

- `createAngularTabs` from `kit95/tabs/angular` for multi-row tab ordering, roving focus, ARIA attributes, disabled guards, and keyboard navigation
- `createAngularNumberInput` from `kit95/number-input/angular` for native stepping (`min=0, max=5, step=2` stopping at `4`, `step=0.001` precision), keyboard, form submission/reset, read-only guards, and optional Kit95 styles
- `kit95/reset.css` for the opt-in global reset
- `kit95/themes/all.css` with runtime theme switching via `data-kit95-theme`
- `kit95/anchor.css`, `kit95/button.css`, `kit95/checkbox.css`, `kit95/groupbox.css`, `kit95/number-input.css`, and `kit95/tabs.css`
- `kit95/fonts/ms_sans_serif.woff2` and `kit95/fonts/ms_sans_serif_bold.woff2`

## Run locally

Build the root library first so `dist/` exists:

```sh
pnpm run build
```

Then install and start the Angular app:

```sh
cd examples/angular
pnpm install
pnpm run dev
```

To typecheck and create a production build:

```sh
pnpm run typecheck
pnpm run build
```

## Verify with a packed tarball

Pack `kit95` from the repository root and install the tarball into an isolated copy of `examples/angular` to verify CSS-only installation with zero React or `styled-components` packages:

```sh
pnpm pack
```

## Resetting a controlled field

Bind the form's reset event to `quantity.onReset($event, input)`, where `input` is the template reference for that number field. Pass the reference when multiple fields share a name. The adapter can also find an untouched field by its unique ID or name. If a parent changes the signal during reset, the first `FormData` read after dispatch uses that value.
