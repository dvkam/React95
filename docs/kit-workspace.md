# How the four kits share code

This public repository has a private pnpm workspace root. Only [Kit95](../packages/kit95/), [Kit2000](../packages/kit2000/), [KitXP](../packages/kitxp/) and [KitVista](../packages/kitvista/) produce installable library archives. Each one supplies 34 styled component families for plain JavaScript and TypeScript, React, Vue, Angular, Solid and Svelte.

Use the [release checks](releases.md) to build one kit. Use [Kit Explorer](../apps/explorer/) to compare the same example across designs. The [component freeze](kit95-freeze.md) covers imports, declarations and behavior across all four kits.

## Why an extra palette falls short

The 59 Kit95 palettes change colors. An XP button also changes its edge, corner radius and default action indicator. An Aero frame changes how the caption, window border and background meet. Changing only the color tokens would leave the Windows 95 shapes in place.

At [dc03895](https://github.com/dvkam/React95/tree/dc03895f501876cd12fd46751f9f902e348ae27f), 31 of the 34 `dom.ts` files and five of the 13 `core.ts` files contain a literal `kit95-`. None of the files named `angular.ts`, `solid.ts`, `svelte.ts` or `vue.ts` contains that prefix. This count excludes stories and tests. It locates places to inspect. Imports can still bring in styled code.

[Tabs](../internal/renderers/src/Tabs/core.ts) still uses a class selector to find rows. [NumberInput](../internal/renderers/src/NumberInput/step.ts) puts its class names beside numeric stepping. These modules stay with the renderers. Only code that can run without a document or a framework belongs in the behavior package.

## Package boundaries

| Area                                | Responsibility                                                                                                                                                 |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Behavior](../internal/behavior/)   | DatePicker calculations, Select and Table state, TransferQueue logic and input composition checks. The TypeScript project uses the ES and worker libraries.    |
| [Renderers](../internal/renderers/) | Markup, browser events, form reset, cleanup, server output, framework bindings and shared CSS.                                                                 |
| [Kits](../packages/)                | A manifest and the visual design for each generation. Kit95 owns the legacy palettes, fonts and optional reset. KitVista offers glass as an opt-in stylesheet. |
| [Contracts](../internal/contracts/) | Tests of the packed exports, types, host ownership, interactions and styling.                                                                                  |
| [Examples](../examples/)            | Six locked consumer installations outside the workspace. Each uses the requested kit and its own framework peers.                                              |
| [Explorer](../apps/explorer/)       | Examples compiled against the public import paths. The [Kit95 workbench](../playground/) also supports local development.                                      |

The [build step](../internal/renderers/materialize.mjs) copies the shared renderers into a temporary directory. It sets the kit's names in the source and replaces local behavior re-exports with their implementations. Vite and TypeScript compile that tree. Consumers get ESM, declarations and static CSS with no private package or sibling kit to resolve.

The six integrations use separate import paths in each kit. Framework peers are optional. A plain JavaScript project can use the DOM and server paths without installing React. Each root entry exports React components. Kit95 also retains its theme helpers.

The [four-kit benchmark](kit-transfer.md) measures packed components with their styles. The earlier experiments below explain why the shared implementation stays private.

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

1. [Select behavior](../internal/behavior/src/Select/core.ts) handles options and selection without importing a framework.
2. The renderer creates the controls and routes browser events to the app. A grouped native select keeps actual option groups. React owns its children. The DOM adapter owns the contents of its host.
3. The build gives the parts their kit-specific classes and data attributes. Each kit supplies the matching borders, colors and focus treatment.
4. An app imports, for example, `kitxp/select/dom`, `kitxp/themes/original.css` and `kitxp/select.css`. It sets `data-kitxp-theme="original"` on the container. Choosing a kit adds no runtime design switch.

Use browser behavior when it works without JavaScript. Keep links, form fields and a sortable server table functional before any client code runs. An adapter that adopts markup must recognize its own kit, preserve edits and skip a control root that another instance already owns.

### Where an adapter needs its own code

A selection event can represent a draft or a committed value. A browser text field reports each edit through `input` and commits through `change`. React calls `onChange` during editing. Keep those names familiar to each framework. Test the order, event target, proposed value, accepted value and cancellation separately. Include controls in a disabled fieldset and in its first legend.

Give the framework a way to render live children. A grouped Select needs real option groups. A table header must keep its cells under the right row. A wrapper element can break both. Reorder a panel that contains an edited field. Check its node identity, focus and selection after the update. A host should release each ref once.

Two copies of the same kit can meet on one page. In a Chromium, Firefox and WebKit test with two copies of [Kit95 at 216e7c2](https://github.com/dvkam/React95/tree/216e7c24aad869d44ba4ec46ebe332d35cb51dbd), one click stepped a number field twice. Test duplicate installs, a node adopted by another document, a clone and a fresh mount after teardown. A per-document registry lost the original claim when the node moved. A marker on the live node kept the claim.

### Keep the kits apart

Two shared keys are intentional. The browser groups native radio buttons by form, name and tree. The kits must agree on the accepted selection when an app declines a change. They must also agree when a host already has an owner. The [ownership test](../internal/contracts/check-ownership.mjs) exercises these cases in both directions. Each kit keeps its own visual namespace.

Apply these rules when extending the kits.

- Prefix public classes, custom properties, theme attributes, animations, font names and generated IDs per kit. Give each server-rendered root a stable prefix and pass it to the client during hydration. Independently installed DOM adapters need distinct IDs even if a template, iframe or detached host moves into the page later.
- Keep defaults on the kit's control or theme scope. A reset is an explicit opt-in. Test nested scopes, portals and a menu that opens outside its owner. Give the portal the owner's theme.
- Fail a build on imports between kits, including type imports and CSS imports. Check the emitted JavaScript, declarations, sourcemaps, CSS URLs and export map as well as the source graph.
- Install one tarball in a fresh directory without workspace links. Compile an ESM consumer. Bundle one control per adapter and inspect the module graph for other kits, other frameworks and unrequested styles.
- Render all four kits together in both stylesheet orders. Change one theme and open each menu. Compare computed colors, dimensions, focus order and IDs before and after each change. Remove one kit and repeat on the survivor.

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

First, [check fonts and scaling in a current Windows browser](windows-checks.md). We measured [archived Windows dialogs](visual-fidelity.md). We still need the corresponding system metrics and fonts from Windows itself. Use a licensed installation for each reference. Record the edition, service pack, theme, display scale, locale and font settings alongside the measurements.

- Read active and inactive start and end colors with [GetSysColor](https://github.com/MicrosoftDocs/sdk-api/blob/656e9656bfaef34dd29cd7ee9e1146aec17e924c/sdk-api-src/content/winuser/nf-winuser-getsyscolor.md#L282-L304). Record whether gradient captions are on.
- Compare caption height with [SM_CYCAPTION](https://github.com/MicrosoftDocs/sdk-api/blob/656e9656bfaef34dd29cd7ee9e1146aec17e924c/sdk-api-src/content/winuser/nf-winuser-getsystemmetrics.md#L522-L530). Record the [caption button measurements and font](https://github.com/MicrosoftDocs/sdk-api/blob/656e9656bfaef34dd29cd7ee9e1146aec17e924c/sdk-api-src/content/winuser/ns-winuser-nonclientmetricsa.md#L80-L90). Check the [structure size on pre-Vista systems](https://github.com/MicrosoftDocs/sdk-api/blob/656e9656bfaef34dd29cd7ee9e1146aec17e924c/sdk-api-src/content/winuser/ns-winuser-nonclientmetricsa.md#L124-L134).
- Store the numbers and the steps to reproduce them. Compare those values with the CSS at the same scale. Review themed window captures separately because system metrics alone cannot describe Luna or Aero.

## When to repeat the checks

The [initial move](https://github.com/dvkam/React95/pull/229) kept Kit95 on its own. The [KitXP pilot](https://github.com/dvkam/React95/pull/232) proved that Window, Button, TextInput, Tabs, NumberInput and grouped SelectNative could share a page with Kit95. All four kits now expose the full family list. Keep the six pilot controls in the mixed forms test.

Test a kit-specific change against that kit's six integrations. For a behavior change, exercise the affected families in every kit. For lockfile, build or package changes, run the full [release checks](releases.md). The [Explorer benchmarks](explorer-transfer.md) separate one kit from a comparison. The [mixed-page checks](../internal/contracts/) run in a common document so that iframe isolation cannot hide a style leak.
