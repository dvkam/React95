# Kit95 0.1.0 component and API freeze

The freeze now covers Kit95, Kit2000, KitXP and KitVista. Keep the 34 families, import paths, types, events and behavior stable across all six integrations. Review [visual changes](visual-fidelity.md) against each kit's own design. Run the [packed checks](releases.md#check-all-four-kits) and [transfer budgets](explorer-transfer.md) before merging.

Keep the same 34 styled families in plain JavaScript and TypeScript, React, Vue, Angular, Solid and Svelte in the [shared workspace](kit-workspace.md). Within a kit, all six integrations use the same design and expose the same behavior. Each framework keeps its own way to pass children, listen for events and manage the DOM.

Pause new components, public options and speculative performance work. Fix regressions, accessibility blockers and broken consumer installs against this baseline. A public API change needs a separate compatibility review and migration instructions. Keep it separate from visual work.

## What every integration must pass

Each family needs its own stylesheet, a typed ESM entry for each integration and a working example with source. The [gallery](../examples/README.md#release-checks) compares all 204 combinations to plain HTML in the same browser. It checks accessible names, roles, styles, position, size and overflow in the original theme and a narrow, right-to-left high contrast layout.

| Families                                                                                                                  | Behavior to preserve                                                   | Limits of the comparison                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Anchor, Button, Checkbox, Radio, TextInput, NumberInput, ColorInput, Select, Slider                                       | Focus, edits, selection, submission and reset on native controls       | The nine field helpers use SelectNative. Custom Select, slider snapping and number steppers need JavaScript. Native pickers vary by device.   |
| Tabs, Table, TreeView                                                                                                     | Keyboard navigation, selection, sort requests and focus during updates | Links, sort forms and folder disclosures can work before attachment. Framework templates and row composition differ.                          |
| DatePicker, MenuList, Tooltip                                                                                             | Calendar navigation, menu selection and tooltip visibility             | Static dates use the browser picker. Custom keyboard behavior needs the client.                                                               |
| FileDropField, TransferQueue                                                                                              | File acceptance and rejection, removal callbacks and focus             | Tests use files in memory. The application owns the upload.                                                                                   |
| FilterBar, VersionCompare, TokenField, PresenceGroup                                                                      | Filtering, reveal changes, editing, selection and focus on removal     | Applications must capture early edits if replacing a server fragment. A matching accessibility tree cannot confirm what a screen reader says. |
| AppBar, Avatar, Counter, Frame, GroupBox, Handle, Hourglass, Monitor, ProgressBar, ScrollView, Separator, Toolbar, Window | Styled output and accessible structure                                 | The gallery covers representative states. It cannot cover every combination of content, palette and motion settings.                          |

React renders and hydrates its own trees. Vue has native Tabs and NumberInput. Most other bindings attach to a host. All 34 families can start with server markup. [Attachment rules](../examples/server-controls.md#what-survives-attachment) specify which nodes and drafts survive. The playground offers 25 static examples. These counts describe different capabilities.

## Check a move

1. Run `pnpm run build` and `pnpm run verify:package --examples ../kit95-apps` outside any existing consumer install. The package check reads the tarball and compares it with [the frozen API](../scripts/kit95-api.txt). It checks paths, conditions, peers, JavaScript exports, asset names and declaration fingerprints. A declaration change can flag a comment or compiler difference. Inspect the emitted types before deciding whether the API changed.
2. Run the [release checks](../examples/README.md#release-checks) against those installed apps. The server host check also covers replacement, cleanup and form edits. Keep the [device checklist](device-checks.md) for release sign-off. Browser emulation cannot verify physical touch devices, NVDA, VoiceOver or TalkBack.
3. Build the [packed playground](../playground/README.md#compare-framework-adapters). Test all previews with `--all-browsers --catalog`. Compare the [direct and cached journeys](../playground/README.md#transfer-at-the-kit95-api-freeze) with the same compression and cache settings. The 50% saving applies to Quick reference on the cached journey. Keep the full workbench budget separate.

To inspect a candidate, unpack its tarball and run the following from the repository root. Keep the snapshot unchanged during the move.

```sh
node scripts/kit95-contract.mjs ../unpacked/package > ../candidate-api.txt
git diff --no-index scripts/kit95-api.txt ../candidate-api.txt
```

The [workspace move](https://github.com/dvkam/React95/pull/229) preserved the Kit95 name and import paths. The [mixed-kit checks](../internal/contracts/) exercise the six pilot controls in all four kits. Keep this snapshot as the Kit95 baseline when another kit changes.
