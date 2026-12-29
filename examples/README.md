# Test the packed examples

Run these commands at the repository root with Node 26 and Chrome installed.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run verify:package --examples
```

Set `CHROMIUM_PATH` to an executable path to use a local Chromium build. Playwright uses the installed browser. The shorter `pnpm run verify:package` command works without a browser.

The verifier packs the library once and extracts it outside the checkout. The examples keep their `file:../..` dependency, which now points to the unpacked release. Each gets a separate frozen install. The verifier checks which framework peers the package can load, runs each type check and builds the production apps.

On machines with four or more logical CPUs available, the verifier builds two apps at a time. Smaller machines build one at a time. Each app still gets its own dependencies. The adapter check builds each fixture once and opens a separate browser context for each app.

The browser checks [plain HTML](html), [React](react), [Vue](vue), [Solid](solid), [Svelte](svelte) and [Angular](angular). It steps number fields with the buttons and keyboard, checks form data and resets, then moves between tabs and checks focus. CI also runs Vue's experimental template mapper on the same install. Mapper diagnostics produce a warning.

To inspect the builds, pass a new directory outside the checkout as the last argument to `pnpm run verify:package --examples`. The verifier leaves the unpacked package there with the apps under `examples/`. Without this argument it cleans up after itself.

## Artwork controls

Each example also builds the same Artwork page. The six apps share [local files and two ticket previews](shared/artwork.ts). Each app supplies its own state and loads only its framework adapter, the original theme and the styles it uses.

After installing an example, run `pnpm run build:controls` in its directory. Serve `dist/controls` as the site root, or `dist/controls/browser` for Angular. Run the default build first if you need both pages. It clears the output directory.

Remove the owner filter with Enter. Open Add filter, choose Ada and apply. The file list should show only map.svg. Press End on the comparison slider. Open Describe changes, then hide and show the controls. The app keeps the owner and reveal percentage. The description closes when the control unmounts. The packed verifier checks these steps in all six builds.

Under People, search for Sam. Two entries share a name. Check the email and team, then use an arrow key and Enter to add one. Backspace in the empty search field focuses the last Remove button. Enter removes the person. The verifier also sends composition events and checks that Enter leaves the selection unchanged during composition.

Refresh switches between a local roster of three people and an empty roster. The people you picked stay selected. No invitations leave the page.

Under Print settings, press Right Arrow on General. Focus skips the disabled Print tab and lands on Paper. Tab moves to its panel. Hide and show the controls to check that Paper stays selected.

Copies starts at 2. Up Arrow steps to 4. The maximum is 5, so another step stays at 4. Enter 3 to check step validation, then clear the field to check required validation. Reset restores 2 immediately, including in form data.

HTML, Angular, Solid and Svelte use `mountNativeNumberInput` from `kit95/number-input/dom`. Copies has a default value and the browser handles reset. The bundler can drop the server markup reader and the extra form listeners for commit callbacks. React and Vue render their own `NumberInput` components.

Use these entries when you need `value`, `onChange` or an existing server field. Each row lists the import path for both functions.

| App     | Import path                            | New field                    | Existing field with `hydrate: true` |
| ------- | -------------------------------------- | ---------------------------- | ----------------------------------- |
| HTML    | `kit95/number-input/dom`               | `mountClientNumberInput`     | `mountNumberInput`                  |
| Angular | `kit95/number-input/angular`           | `connectClientNumberInput`   | `connectNumberInput`                |
| Solid   | `kit95/number-input/solid`             | `createClientNumberInputRef` | `createNumberInputRef`              |
| Svelte  | `kit95/number-input/svelte/attachment` | `attachClientNumberInput`    | `attachNumberInput`                 |

## Release checks

Build a fresh tarball and keep the installed examples. Run these commands from the repository root. The browser scripts use Playwright Core from the isolated HTML app. Install its Firefox and WebKit builds and their Linux dependencies before the cross-browser checks.

```sh
pnpm run build
pnpm run verify:package --examples ../kit95-apps
pnpm --dir ../kit95-apps/examples/html exec playwright-core install firefox webkit
node scripts/check-parity.mjs ../kit95-apps --all-browsers --actions
node scripts/check-adapters.mjs ../kit95-apps --all-browsers
node scripts/check-hydration.mjs ../kit95-apps --all-browsers
node scripts/check-editors.mjs ../kit95-apps --all-browsers
node scripts/check-enhancement.mjs ../kit95-apps --all-browsers
node scripts/check-server-hosts.mjs ../kit95-apps --all-browsers
node scripts/check-interactions.mjs ../kit95-apps
node scripts/check-directory-form.mjs ../kit95-apps
node scripts/check-accessibility.mjs ../kit95-apps --touch
```

To test a different kit that exports all 34 families, pass its archive to the same gallery. For example, run the following after [packing KitXP](../internal/contracts/README.md).

```sh
node scripts/check-parity.mjs ../kit95-apps --kit ../kitxp.tgz --all-browsers --actions
```

Each app loads the selected kit's public imports and styles. The gallery compares its adapters with its own plain HTML output. The check rejects Kit95 classes, IDs, custom properties and dependencies in another kit's gallery. Omit `--kit` to use the Kit95 installation in the six apps.

The [parity check](../scripts/check-parity.mjs) builds the same gallery in six integrations. It compares each framework to plain HTML in the same browser. Each family gets one sample drawn from the [package inventory](../scripts/standalone-controls.ts). The first page uses the original theme at 480 pixels. The second uses the high contrast theme with right-to-left text at 320 pixels. The browser requests reduced motion so the hourglass holds still.

The gallery checks each sample for horizontal overflow. With `--actions`, it also activates links and buttons, edits fields, selects an option and checks the menu, slider, color preview, calendar, tree and tooltip. The file checks choose and drop files in memory, dismiss a rejected file, request queue removal and change the table sort direction. They check the callback data and keyboard focus. It opens a fresh gallery for each direction so the second set of checks starts with untouched controls.

All three browsers compare accessible names, roles, element positions, dimensions and computed styles. Chromium and Firefox also compare full-page screenshots byte for byte. WebKit sometimes paints the one-pixel hatch on the counter differently between loads of the same HTML. The check uses the computed gradient and geometry there.

Set `CHROMIUM_PATH` to an installed Chromium executable. The adapter check mounts, updates and removes the 28 families outside Artwork in all five non-React integrations. It checks an edited field retains focus and text. The [React hydration check](hydration.md) renders all 34 families twice and checks the existing nodes, IDs and edits after hydration.

The [print editors](editors.md) use native table cells and tab sections in Vue, Svelte, Solid and Angular. Their hydration check edits fields before JavaScript loads and reverses the order while a field has focus.

The [enhancement check](fields.md#verify-the-form) edits existing fields before each browser adapter starts. The [directory check](directory/) uses the search form with JavaScript disabled and checks early edits when suggestions load.

The interaction check exercises 17 controls, including linked tabs and number field drafts, using the unbundled DOM entries. It simulates color events and file drops. Files stay in memory. The Artwork check covers keyboard navigation, focus, accessible names, narrow widths, RTL and forced colors in all six apps. The `--touch` run adds a 320px RTL page for each app. It taps controls, checks targets of at least 44 by 44 CSS pixels, removes a selected person and steps a number in both directions. Use the [device checklist](../docs/device-checks.md) for screen readers and native pickers.
