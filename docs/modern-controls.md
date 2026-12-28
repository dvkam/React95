# Which modern controls belong in Kit95?

Promote the [playground command palette](../playground/src/components/CommandPalette.tsx) first. It already searches components and runs actions. The existing Select chooses a value. CommandPalette would run an action or follow a link, then return focus to the caller.

These are design proposals. None of the names below adds an export to the [34 families](../examples/controls.md).

## 1. CommandPalette

Press Ctrl+K in the playground. Try opening a component and changing the theme. Keep these commands in the app. Extract the search, keyboard navigation and focus return so another app could use the same dialog to open files.

Put one recessed search field above a white list. Group matches under short headings such as Views and Examples. Put a keyboard shortcut in the last column only when it works. Use the theme's selection colors and a dotted focus border. Put the result count and the current action in the status bar.

| Task     | Expected behavior                                                                                                                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open     | Focus the search field immediately. Keep focus inside the modal. Let the app choose a shortcut so a page does not intercept the browser's Find command.                                                    |
| Search   | Match the label and aliases. Show a short explanation when there are no matches. Ignore stale responses if the application supplies results asynchronously.                                                |
| Navigate | Leave DOM focus in the field. Connect the field to the list with `aria-controls`. Arrow keys update `aria-activedescendant` and scroll the active option into view. Skip headings and unavailable actions. |
| Run      | Enter runs the active action once. Leave Enter to the input method while the user composes text. Keep destructive actions behind the application's confirmation step.                                      |
| Close    | Escape dismisses the dialog. Restore the opener unless the command navigated or moved focus to a new task.                                                                                                 |

A plain page can start with a search form and a results page. Keep links as links and commands as form buttons. In the dialog, give each listbox option one action. Keep nested links and buttons out of the option. Use a local filter for the 34 component names.

[shadcn's command example](https://github.com/shadcn-ui/ui/blob/42c55c5e1be513ae0229df1a328816b6bd116e62/apps/v4/content/docs/components/radix/command.mdx) separates input, groups, empty results and shortcuts. [Zag's combobox](https://github.com/chakra-ui/zag/blob/49e8b1cb16152e01a79ced8794e0fc6a31f9b115/packages/machines/combobox/src/combobox.machine.ts) distinguishes the highlighted option from the selected value. For Kit95, only an explicit click or Enter should run a command.

## 2. Notification history and Undo

A transfer finishes while the user is in another window. Keep a **Messages (2)** button in the status bar. Open a list with the file, outcome, time and available action. A user who missed an announcement can still read it and retry. Never move focus to a new message.

Start with a composition of TransferQueue, Window, Toolbar and Button. Let the app store the history, decide how long Undo works and handle retries. Use one polite status for batched results. Disable the queue's internal announcements when the app already reports them. Keep an urgent alert for failures that need immediate intervention.

Test a burst of 100 completions, a retry, an expired Undo and closing the window while its opener disappears. Do not remove the only copy of a message on a timer. If a separate short notice proves useful, pause dismissal while it has focus, while the pointer is over it and while the document is hidden.

[Carbon's notifications](https://github.com/carbon-design-system/carbon/blob/ea5518fc152ca5574fcbcf456fe51b35eb337faa/packages/react/src/components/Notification/Notification.tsx) support persistent status messages. [Radix Toast](https://github.com/radix-ui/primitives/blob/908134eaca6e6c7cf2376b20729ae8a218c72600/packages/react/toast/src/toast.tsx) and [Zag's toast group](https://github.com/chakra-ui/zag/blob/49e8b1cb16152e01a79ced8794e0fc6a31f9b115/packages/machines/toast/src/toast-group.machine.ts) show what timed notices cost in focus management and pause handling.

## 3. VerificationCode

Show a single sunken text field with spaced digits, a visible label and an example format. Use a text input so `004237` keeps its leading zeros. A numeric input mode can suggest the phone keypad. The server decides the allowed alphabet, length and expiry.

Start with TextInput, `autocomplete="one-time-code"`, a named field and a submit button. Submit over HTTPS with POST to keep the code out of the URL. Support copying, selecting, pasting and correcting a whole code. Keep one focus stop, one accessible name and one form value. Never auto-submit the last digit or copy codes into logs or playground URLs. Leave delivery and verification to the host app.

[shadcn shows grouped slots](https://github.com/shadcn-ui/ui/blob/42c55c5e1be513ae0229df1a328816b6bd116e62/apps/v4/content/docs/components/radix/input-otp.mdx). [Zag handles paste and autofill](https://github.com/chakra-ui/zag/blob/49e8b1cb16152e01a79ced8794e0fc6a31f9b115/packages/machines/pin-input/src/pin-input.connect.ts) across multiple fields. Test the single-field version with real phone autofill before adding a new control. Drop the proposal if normal TextInput styling handles every case.

## 4. SplitView

Start with the [resizable pane example](../playground/src/views/ExamplesView.tsx). Try a second layout with the playground's component tree beside its preview. Draw a narrow raised divider with a larger transparent hit area. Arrow keys adjust the pane, Home and End reach its limits, and a visible Reset button restores the original split. Give the separator a name and orientation. Set `aria-controls` to the pane ID. Keep `aria-valuemin`, `aria-valuemax` and `aria-valuenow` in the same units. Keep the same reading order in a stacked layout at 320 CSS pixels.

A plain page should show both panes. Add pointer capture and keyboard resizing only after the control mounts. Test lost pointer capture, right-to-left layouts, zoom, touch and a pane that contains an iframe. Let the application save a size when resizing ends. Avoid a storage write on each move.

[React Resizable Panels](https://github.com/bvaughn/react-resizable-panels/blob/d5b86a56c456e6cf2aadc6e921ac65c45c8ead65/README.md) documents separators and saved layouts. [Zag's splitter](https://github.com/chakra-ui/zag/blob/49e8b1cb16152e01a79ced8794e0fc6a31f9b115/packages/machines/splitter/src/splitter.machine.ts) handles keyboard state and direction. The divider belongs in the library if both the playground and an application need that behavior.

## When to add a family

Build each idea in the playground first. Load its code only when the user opens the example. Give the preview a keyboard walkthrough, a narrow layout, source code and a clear way to reset. Keep frequent actions such as opening search, moving a highlight and resizing immediate. Test reduced motion and forced colors.

Before adding a public family, agree on the behavior that applications should share. Write the same keyboard, focus, form and cleanup checks for all six integrations. Compare cold transfers, cached navigation and response time with the existing composition. Keep an example as an example when the new API would only group existing controls.
