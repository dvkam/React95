# How Kit95 controls work

Kit95 supplies the Windows 95 design. An app chooses a theme, loads the control stylesheets and provides its data. It should be able to use a control without writing CSS or recreating its keyboard behavior.

## What ships today

Each of the 34 families ships with static CSS and six [renderer entry points](./examples/controls.md). The package root still exports React. Other integrations load only their own framework and the Kit95 code they import.

| Integration                     | Rendering and ownership                                                                                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React                           | React owns the markup. The packed hydration test renders every family on the server and attaches React in the browser. See [multiline drafts](./examples/hydration.md). |
| Plain JavaScript and TypeScript | Each DOM mount creates and owns its nodes. The application supplies a host and calls `update` and `destroy`.                                                            |
| Vue                             | Vue renders Tabs and NumberInput directly. The other components own a host and mount the DOM control on the client.                                                     |
| Angular, Solid and Svelte       | The adapter mounts the control when the host is ready. It applies options and disposes listeners with the host.                                                         |

The browser adapters share behavior and styles. Their options differ from React props, particularly for children, controlled fields and callbacks. Pass DOM nodes or text to layout mounts. Keep framework-owned children outside those nodes. A client mount needs JavaScript to create content. For a fixed page with editable fields before the client starts, see the [static store export](./examples/html/benchmark/progressive.md).

## Adding an interactive control

1. Keep state transitions, keyboard rules, labels and validation in framework-independent modules. Keep new implementation details private. Preserve existing public `/core` and `/keyboard` paths for applications that already use them.
2. Ship the markup and static CSS together as part of the control's public API. Use the same classes and theme variables in every renderer. Import any required base styles from the control stylesheet. Keep the reset separate. JavaScript must work without a CSS loader on the server.
3. Provide a plain DOM mount for a browser host. Return `update(options)` and `destroy()`. Keep focus and drafts across updates. Release listeners, observers and owned nodes on teardown. The application owns requests, storage and domain decisions.
4. Keep framework imports in their respective adapters. Reuse the [adapter helpers](./src/common/adapters) where the DOM owns the contents of a host. For slotted content, forms or server rendering, preserve the framework's ownership of its children. Share the behavior and test the rendered result.
5. Register exports, styles and a render check in [the inventory](./scripts/standalone-controls.ts). Run `pnpm run sync:exports`. Add a [packed example](./examples/README.md) for each integration. Keep the existing root and React import paths compatible.

## Proving parity

Exercise the same interaction in plain HTML, React, Vue, Angular, Solid and Svelte. Check the theme, keyboard order, accessible names, focus after removal, updates and remounts. For inputs, verify native form submission, reset and validation. Test narrow layouts, right-to-left text and forced colors. Record which browsers and assistive technologies were tested.

Run `pnpm run build` and `pnpm run verify:package --examples`. The verifier renders each React family from the tarball, checks framework-independent JavaScript and declarations without framework peers, and exercises the installed examples in Chromium.

Run the [gallery comparison](./examples/README.md#release-checks) on a packed build to catch differences across the six integrations. Compare an interaction separately when it changes the control's state. A matching screenshot can still hide a difference in a menu's role, a lost draft or an old event listener.

[Measure transfers](./examples/controls.md#measure-the-six-example-apps) against the previous build of the same app. Keep the content and interaction fixed. Report initial and cumulative bytes separately. Measure a real API independently when the example uses one.
