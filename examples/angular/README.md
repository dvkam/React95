# Angular 22 Tabs adapter and standalone CSS example

This example uses the `react95/tabs/angular` signal adapter over the headless Tabs core and static React95 stylesheets in an Angular 22 zoneless standalone app without installing `react`, `react-dom`, or `styled-components`.

## What it uses from `react95`

- `createAngularTabs` from `react95/tabs/angular` for multi-row tab ordering, roving focus, ARIA attributes, disabled guards, and keyboard navigation
- `react95/reset.css` for the opt-in global reset
- `react95/themes/all.css` with runtime theme switching via `data-react95-theme`
- `react95/anchor.css`, `react95/button.css`, `react95/checkbox.css`, `react95/groupbox.css`, and `react95/tabs.css`
- `react95/fonts/ms_sans_serif.woff2` and `react95/fonts/ms_sans_serif_bold.woff2`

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

Pack `react95` from the repository root and install the tarball into an isolated copy of `examples/angular` to verify CSS-only installation with zero React or `styled-components` packages:

```sh
pnpm pack
```
