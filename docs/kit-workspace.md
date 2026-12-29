# Proposal for Kit95, Kit2000, KitXP and KitVista

Use one pnpm workspace. Give each Windows generation its own installable package, stylesheet namespace and visual tests. Share behavior and the tests that describe what happens when someone uses a control. Each package should work on its own.

Keep the current `kit95` name, its React root export and its component paths. The other names below are working names. Check the registry and naming rights before reserving any of them. This proposal changes no package names or exports.

## Why an extra palette falls short

The 59 Kit95 palettes change colors. An XP button also changes its edge, corner radius and default action indicator. An Aero frame changes how the caption, window border and background meet. Changing only the color tokens would leave the Windows 95 shapes in place.

At [dc03895](https://github.com/dvkam/React95/tree/dc03895f501876cd12fd46751f9f902e348ae27f), 31 of the 34 `dom.ts` files and five of the 13 `core.ts` files contain a literal `kit95-`. None of the files named `angular.ts`, `solid.ts`, `svelte.ts` or `vue.ts` contains that prefix. This count excludes stories and tests. It locates places to inspect. Imports can still bring in styled code.

For example, [Tabs](../internal/renderers/src/Tabs/core.ts) exports class names and uses a class selector to find rows. [NumberInput](../internal/renderers/src/NumberInput/step.ts) puts its class names beside numeric stepping. Split those responsibilities before a second kit depends on either module. Keep compatibility exports inside Kit95.

## Package boundaries

| Workspace area                                                              | Owns                                                                                              | Can import                                        |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `internal/behavior`                                                         | Numeric stepping, navigation, filtering, sort transitions and data types                          | Plain ESM modules in the same layer               |
| `internal/renderers`                                                        | Semantic parts, browser events, form reset, ref cleanup, server escaping and framework lifecycles | Behavior and the selected platform only           |
| `packages/kit95`, `packages/kit2000`, `packages/kitxp`, `packages/kitvista` | Public components, part classes, CSS, palettes, icons and any extra decorative markup             | Their own files and private shared sources        |
| `internal/contracts`                                                        | A family list, interactions, compile fixtures and expected accessible output                      | Test utilities                                    |
| `apps/playground` and `apps/docs`                                           | Pages, copyable examples and comparisons                                                          | Public paths of packed kits                       |
| `fixtures`                                                                  | Independent consumer installs for each framework and plain HTML                                   | The tarball under test and the selected framework |

Keep the workspace root private. Share source with `workspace:*` development dependencies. Start by compiling only the shared modules a kit needs into that kit's own ESM distribution. Preserve module boundaries for tree shaking. Inline or rebase declarations as part of the build. A consumer should never resolve a private workspace package, alias or a source path outside its tarball.

Keep framework peers optional. A Vue app should load Vue and the selected control. The plain DOM and server paths must import without any framework present. Each kit keeps one package with subpaths for the six integrations. Four kits and six integrations give 24 test targets. They do not require 24 public packages.

### What sharing one module saved

We packed two test kits with the same [TransferQueue](https://github.com/dvkam/React95/tree/22d3c6dc79ef7c40e5e51ce7f8824002f76cabf4/src/TransferQueue) and different CSS prefixes. Each app started an upload, updated its progress and bound Cancel. We installed the tarballs outside the workspace, checked the declarations with TypeScript 7.1.2 and built the app with Vite 8.4.6. The table counts JavaScript bytes with Node 26.13.0's default compression settings. It excludes CSS, headers and any new artwork.

| How the app gets queue behavior     | Packages installed |  gzip | Brotli |
| ----------------------------------- | -----------------: | ----: | -----: |
| One kit, built in                   |                  1 | 4,073 |  3,676 |
| One kit, public dependency          |                  2 | 4,073 |  3,676 |
| Two kits, built into each           |                  2 | 4,889 |  4,122 |
| Two kits, same public version       |                  3 | 4,511 |  3,954 |
| Two kits, different public versions |                  4 | 4,889 |  4,122 |

A shared public dependency saved 378 gzip bytes when both kits resolved the same version. Changing only the second dependency's version to 0.1.1 erased the saving.

We repeated the comparison with [Select, NumberInput and Table](https://github.com/dvkam/React95/tree/8c087956adcac2fd515325f42436868768d27aa4/src). A shared module saved 85 gzip bytes when we bundled two kits together. With three kits, the smaller raw JavaScript file cost 598 more bytes after gzip. All 18 browser cases passed across Chromium, Firefox and WebKit.

The result changes when a route loads the second kit later. Chromium recorded these requests. Each column sums HTML, CSS and JavaScript response bodies in gzip bytes. It excludes headers.

| Page                          | Behavior            | First visit | Added by second kit |  Total |
| ----------------------------- | ------------------- | ----------: | ------------------: | -----: |
| TransferQueue                 | Built in            |       6,369 |               5,340 | 11,709 |
| TransferQueue                 | One public version  |       6,382 |               4,134 | 10,516 |
| TransferQueue                 | Two public versions |       6,372 |               5,340 | 11,712 |
| Select, NumberInput and Table | Built in            |      13,415 |              12,369 | 25,784 |
| Select, NumberInput and Table | One public version  |      13,491 |              11,765 | 25,256 |

Sharing code added 76 bytes to the first visit on the three-control page. It saved 528 bytes across both visits. Repeat with the six pilot controls, a real framework runtime and the app's lockfile before adding a public package. Record how often people open a second kit.

A packaging trial left the shared model as a private development dependency. The installed app could not import it. Bundling the model into JavaScript fixed the import, but TypeScript still rejected declarations that referenced the private package. Test both resolution paths on every release.

### A control through the layers

1. Tabs behavior accepts the current value, available items, orientation and a key. It returns the next candidate. It has no class names, document access or framework imports.
2. The renderer maps that result to the host's updates. It keeps panel nodes, input drafts and focus. React owns React children. A DOM mount owns only its host contents. The adapter cleans up on unmount.
3. Each kit supplies the parts for that control at build time. An XP heading can add an inert decorative edge. The label, interactive element, accessible name and keyboard path stay the same.
4. The kit exports the styled entry and its static stylesheet. A consumer imports only the chosen kit and control. Avoid a runtime switch over every Windows version.

Use browser behavior when it works without JavaScript. Keep links, form fields and a sortable server table functional before any client code runs. An adapter that adopts markup must recognize its own kit, preserve edits and skip a control root that another instance already owns.

### Where an adapter needs its own code

A selection event can represent a draft or a committed value. A browser text field reports each edit through `input` and commits through `change`. React calls `onChange` during editing. Keep those names familiar to each framework. Test the order, event target, proposed value, accepted value and cancellation separately. Include controls in a disabled fieldset and in its first legend.

Give the framework a way to render live children. A grouped Select needs real option groups. A table header must keep its cells under the right row. A wrapper element can break both. Reorder a panel that contains an edited field. Check its node identity, focus and selection after the update. A host should release each ref once.

Two copies of the same kit can meet on one page. In a Chromium, Firefox and WebKit test with two copies of [Kit95 at 216e7c2](https://github.com/dvkam/React95/tree/216e7c24aad869d44ba4ec46ebe332d35cb51dbd), one click stepped a number field twice. Test duplicate installs, a node adopted by another document, a clone and a fresh mount after teardown. A per-document registry lost the original claim when the node moved. A marker on the live node kept the claim.

### Keep the kits apart

- Prefix public classes, custom properties, theme attributes, animations, font names and generated IDs per kit. Give each server-rendered root a stable prefix and pass it to the client during hydration. Independently installed DOM adapters need distinct IDs even if a template, iframe or detached host moves into the page later.
- Keep defaults on the kit's control or theme scope. A reset is an explicit opt-in. Test nested scopes, portals and a menu that opens outside its owner. Give the portal the owner's theme.
- Fail a build on imports between kits, including type imports and CSS imports. Check the emitted JavaScript, declarations, sourcemaps, CSS URLs and export map as well as the source graph.
- Install one tarball in a fresh directory without workspace links. Compile an ESM consumer. Bundle one control per adapter and inspect the module graph for other kits, other frameworks and unrequested styles.
- Render Kit95 beside the pilot kit in both stylesheet orders. Change one theme and open each menu. Compare computed colors, dimensions, focus order and IDs before and after each change. Remove one kit and repeat on the survivor.

## What to learn from the references

| Source                                                                                                                                                                                                                                                                                                                                                       | Evidence and design decision                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [TanStack Charts Angular adapter](https://github.com/TanStack/charts/blob/4c39c0649803f4265cca7db543e5d9f0365678d8/docs/framework/angular/adapter.md) and [its SSR tests](https://github.com/TanStack/charts/blob/4c39c0649803f4265cca7db543e5d9f0365678d8/packages/angular-charts/src/Chart.ssr.test.ts)                                                    | One shared controller handles updates. Angular mounts after rendering. Its tests check server output, adoption and destruction. Use these as separate acceptance checks for Kit95.                                                                                      |
| [Zag Tabs](https://github.com/chakra-ui/zag/blob/49e8b1cb16152e01a79ced8794e0fc6a31f9b115/packages/machines/tabs/src/tabs.machine.ts) and [Ark React Tabs](https://github.com/chakra-ui/ark/blob/5a9cf0f647ab22b450f5fff8e2ae9b0c240c10b5/packages/react/src/components/tabs/tabs-root.tsx)                                                                  | Focus, activation and direction can live outside the framework. Keep that split internal. The public kit still supplies the Windows design.                                                                                                                             |
| [98.css borders](https://github.com/jdan/98.css/blob/b1d7a907371bbe523d6f64e3af97f714fdbd6d6a/style.css#L51-L73) and [license](https://github.com/jdan/98.css/blob/b1d7a907371bbe523d6f64e3af97f714fdbd6d6a/LICENSE)                                                                                                                                         | The raised and pressed edges reverse light and shadow. Use that comparison to check Kit95's existing edges. Windows 98 is a neighboring release. Its CSS includes global selectors that would affect unrelated controls.                                                |
| [Windows 2000 desktop](https://github.com/wieslawsoltes/Win2000/blob/1a3cd1219da30d42d30c7283a00af4a5953c6ba0/app/desktop.css#L343-L390) and [third-party notices](https://github.com/wieslawsoltes/Win2000/blob/1a3cd1219da30d42d30c7283a00af4a5953c6ba0/THIRD_PARTY_NOTICES.md)                                                                            | Compare the [colors and type](https://github.com/wieslawsoltes/Win2000/blob/1a3cd1219da30d42d30c7283a00af4a5953c6ba0/app/desktop.css#L13-L28), square relief and active caption gradient. The project gives no general code license. Use it as a visual reference only. |
| [XP.css buttons](https://github.com/botoxparty/XP.css/blob/376f42eb274361939eaad3b0943204c053ad26c4/themes/XP/_buttons.scss), [caption](https://github.com/botoxparty/XP.css/blob/376f42eb274361939eaad3b0943204c053ad26c4/themes/XP/_window.scss) and [license](https://github.com/botoxparty/XP.css/blob/376f42eb274361939eaad3b0943204c053ad26c4/LICENSE) | Compare Luna's rounded frame with its smaller control radii, blue focus ring and warm hover edge. The project has an MIT code license. Treat embedded fonts and images separately.                                                                                      |
| [vista.css frame](https://github.com/VladIftime/vista.css/blob/f55cca2e9aff39125f881deebe75ec9169a68bec/gui/_window.scss), [license](https://github.com/VladIftime/vista.css/blob/f55cca2e9aff39125f881deebe75ec9169a68bec/LICENSE) and [asset notice](https://github.com/VladIftime/vista.css/blob/f55cca2e9aff39125f881deebe75ec9169a68bec/NOTICE.md)      | Compare caption buttons, layered edges and glass against an opaque Basic frame. Its MIT code license leaves rights to extracted system artwork with Microsoft.                                                                                                          |
| [Microsoft window frames](https://github.com/MicrosoftDocs/win32/blob/bc82a65f74ef2c4f2f44a3d7db5f7cfebfdc3583/desktop-src/uxguide/win-window-frames.md#L105-L119) and [fonts](https://github.com/MicrosoftDocs/win32/blob/bc82a65f74ef2c4f2f44a3d7db5f7cfebfdc3583/desktop-src/uxguide/vis-fonts.md)                                                        | These guides describe Windows 7. Use their advice about legibility on glass as a check. Verify Vista proportions against Vista itself.                                                                                                                                  |

Record the reference application as well as the operating system. Microsoft's [Find dialog](https://github.com/MicrosoftDocs/win32/blob/bc82a65f74ef2c4f2f44a3d7db5f7cfebfdc3583/desktop-src/dlgbox/find-and-replace-dialog-boxes.md#L27-L33) pairs a blue caption with square controls. Check the [common controls version and visual styles setting](https://github.com/MicrosoftDocs/win32/blob/bc82a65f74ef2c4f2f44a3d7db5f7cfebfdc3583/desktop-src/Controls/using-visual-styles.md#L19) before treating a screenshot as the default theme.

Microsoft's [Vista button illustration](https://github.com/MicrosoftDocs/win32/blob/bc82a65f74ef2c4f2f44a3d7db5f7cfebfdc3583/desktop-src/Controls/button-types-and-styles.md#L26-L36) shows the default and pressed states in a real dialog. Check the focus indicator separately from the action bound to Enter. The same guide places [split buttons and command links](https://github.com/MicrosoftDocs/win32/blob/bc82a65f74ef2c4f2f44a3d7db5f7cfebfdc3583/desktop-src/Controls/button-types-and-styles.md#L56-L68) in Vista. A Windows 95 version would be a new design. The illustration gives no display scale.

Check contrast along the whole title. In the Windows 2000 reference above, white on `#0a246a` reaches 14.25:1. White on the pale end of that gradient, `#a6caf0`, falls to 1.70:1. Keep the lighter part past the text or darken the background under the title. Test long titles, both reading directions and inactive windows.

Draw the edges in CSS and create original icons. Use local system font stacks with measured fallbacks. For each reference capture, record the Windows edition, theme, scale, font settings, source and allowed use. Check normal, default, active, inactive, disabled and keyboard focus states. Keep an opaque fallback for reduced transparency and forced colors. Record any deliberate differences for readable contrast, touch and zoom.

### Verify measurements on Windows

A recreation gives us dimensions to check. We have no measurements from an original Windows 2000, XP or Vista installation yet. Use a licensed installation for each reference. Record the edition, service pack, theme, display scale, locale and font settings alongside the measurements.

- Read active and inactive start and end colors with [GetSysColor](https://github.com/MicrosoftDocs/sdk-api/blob/656e9656bfaef34dd29cd7ee9e1146aec17e924c/sdk-api-src/content/winuser/nf-winuser-getsyscolor.md#L282-L304). Record whether gradient captions are on.
- Compare caption height with [SM_CYCAPTION](https://github.com/MicrosoftDocs/sdk-api/blob/656e9656bfaef34dd29cd7ee9e1146aec17e924c/sdk-api-src/content/winuser/nf-winuser-getsystemmetrics.md#L522-L530). Record the [caption button measurements and font](https://github.com/MicrosoftDocs/sdk-api/blob/656e9656bfaef34dd29cd7ee9e1146aec17e924c/sdk-api-src/content/winuser/ns-winuser-nonclientmetricsa.md#L80-L90). Check the [structure size on pre-Vista systems](https://github.com/MicrosoftDocs/sdk-api/blob/656e9656bfaef34dd29cd7ee9e1146aec17e924c/sdk-api-src/content/winuser/ns-winuser-nonclientmetricsa.md#L124-L134).
- Store the numbers and the steps to reproduce them. Compare those values with the CSS at the same scale. Review themed window captures separately because system metrics alone cannot describe Luna or Aero.

## Rollout

1. **Keep the [Kit95 baseline](kit95-freeze.md) fixed.** The package check records the exports and declarations. Use the same six consumer apps, browser checks and transfer budgets throughout the move.
2. **Move Kit95 alone.** Make the root private and move the library to its package. Move the playground and Storybook build paths separately. Compare the packed files and run all consumer tests outside the workspace. Revert the move if resolving a sibling package hides a broken import.
3. **Prove two kits can coexist.** Start with KitXP. Its shapes will expose assumptions a second square-edged design could hide. Try Window, Button, TextInput and Tabs in all six integrations. Then add NumberInput and grouped SelectNative to test keyboard input, form submission and reset. Verify that the select contains real option groups and options. Test both kits on one page. Keep all other KitXP entries unavailable.
4. **Fill the shared family list.** Finish KitXP in tested groups. Start Kit2000 when the two-kit boundary holds. Add KitVista Basic before glass. Each new family needs a keyboard example, a server strategy, a size comparison and a visual review in every kit that claims it.
5. **Release kits independently.** Publish a capability matrix from the packed builds. Gate each release on all supported families, one clean consumer install per adapter, manual assistive technology results, licenses and rollback instructions. Do not mark an unimplemented path as supported.

### Playground, docs and build cost

Give the playground a kit picker above its theme picker. Keep kit, adapter, family, example and theme in the URL. Load only the selected preview. Use an isolated iframe for each side of a comparison and a separate same-document fixture to detect style leaks. Generate the displayed import paths and examples from the same source that the build compiles. A missing family should show its status without falling back to Kit95.

Keep the six example installs independent of workspace hoisting. Test a kit-only change against its six targets. A behavior change runs the affected families in every kit. A lockfile, build config or package boundary change runs the full matrix. Build each tarball once and reuse it across tests. Measure the job durations and cache hits before adding a task runner. Keep the same checks available locally when Actions minutes run out.
