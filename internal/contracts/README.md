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

The HTML test also mounts two kits in one native radio group. After the app rejects a change, the form must still submit the old value. The API check verifies that a second kit cannot hydrate a host until its owner releases it.

## All 34 families

For a complete local run, use [the four-kit release command](../../docs/releases.md#check-all-four-kits). Use the commands below to repeat an individual check.

Run the API check against each release candidate. It compares all six renderer paths per family, public exports and TypeScript declarations. It also imports the server helpers in an isolated app without framework peers.

```sh
pnpm --dir packages/kit95 pack --out ../../../kit95.tgz
node internal/contracts/check-api.mjs ../kit95.tgz ../kitxp.tgz
node scripts/check-parity.mjs ../kit95-apps --kit ../kitxp.tgz --all-browsers --actions
node scripts/check-hydration.mjs ../kit95-apps --kit ../kitxp.tgz --all-browsers
node scripts/check-server-hosts.mjs ../kit95-apps --kit ../kitxp.tgz --all-browsers
```

The gallery checks each adapter against the same kit's HTML. Keep the [Kit95 release checks](../../examples/) for the frozen API and transfer budgets.

## Check each package on its own

Run this from the workspace root after installing the locked development dependencies and packing the kits. Pass one or more local tarballs.

```sh
node scripts/check-consumers.mjs ../packs/kit95-0.1.0.tgz ../packs/kitxp-0.1.0.tgz
```

The check creates six temporary consumers per archive. It unpacks only the selected kit and links the framework packages for one consumer at a time. The DOM consumer has no framework. The check fails if the kit can find a sibling kit or an unrelated framework in a parent directory. Use a system temporary directory outside the checkout.

TypeScript checks each consumer in strict NodeNext mode, including the declarations it imports. Node then loads the same ES modules. The catalog supplies the expected component, adapter, server and hydration paths. The check needs no network access. The browser checks cover styles and interaction.

Use the [nested theme check](../../docs/packed-styles.md) for embedded windows and [measure the cost of adding a kit](../../docs/kit-transfer.md) with the same tarballs.

## Compare standalone and combined styles

Run this from the workspace root with two or more release archives. The first directory supplies the locked Playwright installation. The script unpacks every kit into its own folder under the system temporary directory.

```sh
node scripts/check-styles.mjs ../kit95-apps ../kit95.tgz ../kitxp.tgz ../kit2000.tgz ../kitvista.tgz --all-browsers
```

Each browser renders all 34 HTML controls per kit in one document for each palette. The test compares each standalone stylesheet with its own kit's `controls.css`. It then loads the kits together in both orders, first with the aggregate sheets and then with all the individual sheets. It checks layout, computed styles, pseudo-elements, focus, open Select menus and native HTML outside the kits. The Select and ColorInput samples include flat and disabled variants. Each MenuList sits in a separate themed host outside the gallery.

Omit `kit95/reset.css` on mixed pages. This optional reset changes styles across the document, including the line height of other kits.
