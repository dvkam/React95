# How the four kits render controls

Kit95, Kit2000, KitXP and KitVista each supply a complete Windows design. An app chooses a kit and a theme, loads the control stylesheets and provides its data. The [workspace guide](./docs/kit-workspace.md) explains how the kits share behavior and keep their CSS separate.

## What ships today

Each of the 34 families ships with static CSS and six [renderer entry points](./examples/controls.md). The package root still exports React. Other integrations load only their own framework and the kit code they import. The examples below use Kit95. Substitute the chosen package name for component, theme and server imports.

[Render all 34 families on the server](./examples/server-controls.md) with `kit95/server` and a document supplied by your app. A browser can use the resulting HTML without a framework. The optional [framework bindings](./examples/server-controls.md#attach-through-a-framework) let the application manage updates and cleanup.

| Integration               | Who owns the markup                                                                                 | How to start with HTML                                                                                                                                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React                     | React renders every family.                                                                         | Render the same tree on the server and call `hydrateRoot`. See [multiline drafts](./examples/hydration.md).                                                                     |
| JavaScript and TypeScript | Each DOM mount owns its control. The caller owns the host and calls `update` and `destroy`.         | Call `hydrateControl` on a dedicated host. For a [matching field](./examples/fields.md#keep-edits-made-before-javascript-loads), the normal mount also accepts `hydrate: true`. |
| Vue                       | Vue renders Tabs and NumberInput. Most adapters own the contents of a host after mount.             | Call `useHydratedControl` on a host ref. Vue can also render [SelectNative on Node](./examples/pickers.md#render-a-vue-select-on-the-server) or NumberInput with `hydrate`.     |
| Angular, Solid and Svelte | The adapter mounts when the host is ready. It applies options and disposes listeners with the host. | Use `connectHydratedControl`, `createHydratedControl` or `attachHydratedControl` for a server fragment. Existing field bindings also accept `hydrate: true`.                    |

### Choose how much JavaScript to send

- **A form or link.** Start with [server-rendered fields](./examples/fields.md#render-fields-on-the-server). The browser can navigate, validate, submit and reset the form without a framework. Check incoming values on the server.
- **A mostly static page with one interactive area.** Give the control its own host. Load its adapter when the page needs it. The [directory](./examples/directory#a-page-that-works-without-a-framework-runtime) supports ordinary form submissions and adds search suggestions when the client starts. The [store export](./examples/html/benchmark/progressive.md) uses a small script for a fixed tab strip and step buttons.
- **An application with shared state.** Use the [framework adapter](./examples/controls.md#choose-an-adapter) to connect updates, handlers and cleanup to the application. In the [Artwork example](./examples/README.md#artwork-controls), changing a filter updates the files, and switching tabs keeps the print draft.

### What works before JavaScript loads

| Task                    | Start with                                                                                      | What the browser does                                   | What the app can add                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Fill out a form         | [Nine field helpers](./examples/fields.md#render-fields-on-the-server) in `kit95/fields/server` | Navigate links, edit fields, validate, submit and reset | Attach callbacks to existing fields. Choose which values the app controls.           |
| Sort a report           | [Table](./examples/data-controls.md#sort-on-the-server) in `kit95/table/server`                 | Submit a sort request with a native button              | Return the rows in the requested order.                                              |
| Navigate sections       | [Tabs](./examples/controls.md#server-rendered-sections) in `kit95/tabs/server`                  | Follow links to visible sections                        | Call `enhanceTabs` to add tab selection and arrow keys.                              |
| Browse folders          | [TreeView](./examples/server-controls.md#render-a-folder-list)                                  | Open and close folders with native disclosures          | Read the open branches and add keyboard navigation.                                  |
| Edit cells and sections | [Vue, Svelte, Angular and Solid templates](./examples/editors.md)                               | Keep text in ordinary form fields                       | Hydrate the template, then attach the tab controller. Use stable IDs when rows move. |

The [print ticket](./examples/html/README.md#print-a-ticket-without-javascript) combines fields, a table and section links in one HTML file. The browser can open and print it offline. The [playground](./playground/README.md#compare-framework-adapters) downloads the original template, so fill it in after saving it.

Before the client attaches, native browser behavior applies. A slider accepts intermediate values. The client adds snapping to steps or marks. JavaScript enforces read-only selection and wires the custom number steppers. Use `defaultValue` and `defaultChecked` for editable drafts. Explicit controlled values win when the adapter starts.

For a new [NumberInput](./examples/controls.md#numberinput), choose `mountNativeNumberInput` when the form owns the value. Use `mountClientNumberInput` for application state. To keep an existing field, use `mountNumberInput` with `hydrate: true`.

Give each control one owner. Pass DOM nodes or text to layout mounts. Keep framework-owned children outside those nodes. Choose the [packed playground](./playground/README.md#compare-framework-adapters) to compare examples across all six integrations. The options differ from React props, especially for children, controlled fields and callbacks.

## Adding an interactive control

1. Keep state transitions, keyboard rules, labels and validation in framework-independent modules. Keep new implementation details private. Preserve existing public `/core` and `/keyboard` paths for applications that already use them.
2. Ship the markup and static CSS together as part of the control's public API. Use the same classes and theme variables in every renderer. Import any required base styles from the control stylesheet. Keep the reset separate. JavaScript must work without a CSS loader on the server.
3. Provide a plain DOM mount for a browser host. Return `update(options)` and `destroy()`. Keep focus and drafts across updates. Release listeners, observers and owned nodes on teardown. The application owns requests, storage and domain decisions.
4. Keep framework imports in their respective adapters. Reuse the [adapter helpers](./internal/renderers/src/common/adapters) where the DOM owns the contents of a host. For slotted content, forms or server rendering, preserve the framework's ownership of its children. Share the behavior and test the rendered result.
5. Register exports, styles and a render check in [the inventory](./scripts/standalone-controls.ts). Run `pnpm run sync:exports` for Kit95. For each other kit, run `pnpm run build --sync` inside the package and review its export changes. Add a [packed example](./examples/README.md) for each integration. Keep the existing root and React import paths compatible.

## Proving parity

Exercise the same interaction in plain HTML, React, Vue, Angular, Solid and Svelte. Check the theme, keyboard order, accessible names, focus after removal, updates and remounts. For inputs, verify native form submission, reset and validation. Test narrow layouts, right-to-left text and forced colors. Record the browser, device and assistive technology in the [manual checks](./docs/device-checks.md).

Run `pnpm run build` and `pnpm run verify:package --examples`. The verifier renders every React and DOM family from the tarball. It checks framework-independent JavaScript and declarations without framework peers, then exercises the installed examples in Chromium.

Run the [gallery comparison](./examples/README.md#release-checks) on a packed build to catch differences across the six integrations. Compare an interaction separately when it changes the control's state. A matching screenshot can still hide a difference in a menu's role, a lost draft or an old event listener.

[Measure transfers](./examples/controls.md#measure-the-six-example-apps) against the previous build of the same app. Keep the content and interaction fixed. Report initial and cumulative bytes separately. Measure a real API independently when the example uses one.

## Release checks and proposed controls

Use the [release guide](./docs/releases.md) to pack a kit and validate independent installs. The [modern controls notes](./docs/modern-controls.md) explain which interactions to try in the playground before adding public exports.
