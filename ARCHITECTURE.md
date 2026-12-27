# How Kit95 controls work

Kit95 supplies the Windows 95 design. An app chooses a theme, loads the control stylesheets and provides its data. It should be able to use a control without writing CSS or recreating its keyboard behavior.

## What ships today

All 34 families have static CSS and React components. The table counts a framework adapter only when the package exports one for that family. Styling native HTML with a stylesheet is useful, but it does not supply an adapter.

| Families                                                                                     | Available outside React                                                                                                                              |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| FilterBar, VersionCompare, TokenField, PresenceGroup, Tabs                                   | Kit95 renders the complete control in plain JavaScript, Vue, Angular, Solid and Svelte. See the [styled controls guide](./examples/controls.md).     |
| NumberInput                                                                                  | Vue renders components. Angular, Solid and Svelte supply bindings for application templates. Plain JavaScript controllers attach to existing markup. |
| DatePicker, FileDropField, MenuList, Select, Slider, Table, Tooltip, TransferQueue, TreeView | Shared helpers or controllers under `/core`. The app supplies markup and connects the behavior.                                                      |
| The other 19 families                                                                        | Stylesheets for HTML. No dedicated framework adapters yet.                                                                                           |

FilterBar, VersionCompare, TokenField and PresenceGroup support React server rendering and hydration. React and Vue render Tabs with their own components. Plain JavaScript, Angular, Solid and Svelte mount the controls in the browser. A client mount does not establish server rendering support.

## Adding an interactive control

1. Keep state transitions, keyboard rules, labels and validation in framework-independent modules. Keep new implementation details private. Preserve existing public `/core` and `/keyboard` paths for applications that already use them.
2. Ship the markup and static CSS together as part of the control's public API. Use the same classes and theme variables in every renderer. Import any required base styles from the control stylesheet. Keep the reset separate. JavaScript must work without a CSS loader on the server.
3. Provide a plain DOM mount for a browser host. Return `update(options)` and `destroy()`. Keep focus and drafts across updates. Release listeners, observers and owned nodes on teardown. The application owns requests, storage and domain decisions.
4. Keep framework imports in their respective adapters. Reuse the [adapter helpers](./src/common/adapters) where the DOM owns the contents of a host. For slotted content, forms or server rendering, preserve the framework's ownership of its children. Share the behavior and test the rendered result.
5. Register exports, styles and a render check in [the inventory](./scripts/standalone-controls.ts). Run `pnpm run sync:exports`. Add a [packed example](./examples/README.md) for each integration. Keep the existing root and React import paths compatible.

## Proving parity

Exercise the same interaction in plain HTML, React, Vue, Angular, Solid and Svelte. Check the theme, keyboard order, accessible names, focus after removal, updates and remounts. For inputs, verify native form submission, reset and validation. Test narrow layouts, right-to-left text and forced colors. Record which browsers and assistive technologies were tested.

Run `pnpm run build` and `pnpm run verify:package --examples`. The verifier renders each React family from the tarball, checks framework-independent JavaScript and declarations without framework peers, and exercises the installed examples in Chromium.

[Measure transfers](./examples/controls.md#measure-the-six-example-apps) against the previous build of the same app. Keep the content and interaction fixed. Report initial and cumulative bytes separately. Measure a real API independently when the example uses one.
