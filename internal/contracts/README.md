# Test packed kits on one page

Run these commands at the workspace root. Choose a new directory outside the checkout for the [six Kit95 apps](../../examples/README.md#release-checks). Set `CHROMIUM_PATH` to your Chromium executable.

```sh
pnpm run build
pnpm run verify:package --examples ../kit95-apps
pnpm --dir packages/kitxp pack --out ../../../kitxp.tgz
node internal/contracts/check-pilot.mjs ../kit95-apps ../kitxp.tgz
```

Pass more kit tarballs after `../kitxp.tgz` to test them on the same page. Add `--all-browsers` to repeat the checks in Firefox and WebKit after you install those browsers.

The [builder](build-pilot.mjs) unpacks the extra tarballs into a temporary consumer inside each app. It uses that app's TypeScript compiler and installed peers. It changes only the package name in the [fixture imports](fixtures/). Vite builds one entry per kit. The check follows each entry's JavaScript imports through shared chunks and rejects a different kit or framework.

Each [browser test](check-pilot.mjs) compares the computed styles of Window, Tabs, TextInput, NumberInput, grouped SelectNative and Button with each stylesheet alone and with all stylesheets in both orders. It changes one kit's theme color and checks the others. It edits and submits a form, checks canceled and accepted resets, and uses the keyboard to skip a disabled tab. After unmount, a detached stepper must stop responding and a remaining form must still work.

The checks cover the six pilot controls. Keep the Kit95 release checks for its other families, server markup and transfer budgets.
