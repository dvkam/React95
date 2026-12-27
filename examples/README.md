# Test the packed examples

Run these commands at the repository root with Node 26 and Chrome installed.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run verify:package --examples
```

Set `CHROMIUM_PATH` to an executable path to use a local Chromium build. Playwright uses the installed browser. The shorter `pnpm run verify:package` command works without a browser.

The verifier packs the library once and extracts it outside the checkout. The examples keep their `file:../..` dependency, which now points to the unpacked release. Each gets a separate frozen install. The verifier checks which framework peers the package can load, runs each type check and builds the production apps.

The browser checks [plain HTML](html), [React](react), [Vue](vue), [Solid](solid), [Svelte](svelte) and [Angular](angular). It steps number fields with the buttons and keyboard, checks form data and resets, then moves between tabs and checks focus. CI also runs Vue's experimental template mapper on the same install. Mapper diagnostics produce a warning.

To inspect the builds, pass a new directory outside the checkout as the last argument to `pnpm run verify:package --examples`. The verifier leaves the unpacked package there with the apps under `examples/`. Without this argument it cleans up after itself.
