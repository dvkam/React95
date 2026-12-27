# React order form

This React 19 example uses `kit95/number-input`, `kit95/tabs` and their stylesheets. Change the quantity with the keyboard, enter a length, then submit to see the receipt. The quantity is controlled. The length uses its native default on reset.

Run these commands at the repository root.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm --dir examples/react install --frozen-lockfile
pnpm --dir examples/react run dev
```

Run `pnpm --dir examples/react run typecheck` and `pnpm --dir examples/react run build` to check the app locally. See [the packed checks](../README.md) to test the release files in Chrome.
