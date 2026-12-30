# Check the kits on a device

## Compare Windows designs

[Build Kit Explorer](../apps/explorer/) and open `/kits/index.html#window/html/all`. Use the same browser, zoom and input method throughout a comparison. Record the device, browser, assistive technology, kit, integration and URL with each result.

1. With the keyboard or screen reader, enter each named preview. Change Copies to 3 and choose Letter under US paper sizes. Press Print. Confirm that the result says "Preview: 3 × Letter". Check that no other preview changes.
2. Expand that kit, switch to High contrast and return to the comparison. The field should keep 3. Press Reset and confirm that the form shows A4 and 2. Close and reopen the window. Check that you can reach the form again.
3. In Guide, turn on thicker focus outlines and reduced motion. Check the focus indicator on both the preview controls and the toolbar. Open a second tab on the same origin. Check that the settings apply there too.
4. On desktop, close Guide and keep focus on its button outside the previews. Press `/` and type `unknown component`. Listen for "No matches". Press Escape and type `version compare`. Expect one match. If you use an input method editor, confirm a candidate with Enter. Focus should stay in the search field. Press Enter after composition ends to open the preview.
5. Follow the [VersionCompare steps](#move-between-versioncompare-previews) in both palettes. Try voice commands for the Increase and Decrease buttons. Open the Code dialog and say "Click Close code". Check that focus returns to the same kit's Code button. Record any missing or interrupted speech, repeated values or unexpected focus moves.

Repeat with React, Vue, Angular, Solid and Svelte. On a touch device, also check the component menu, scrolling, target sizes and rotation. Use an actual device to verify browser zoom, screen reader gestures and speech.

### Search with Orca

We tried step 4 with desktop keys on Linux. We paused between search, clear and navigation. Orca 48.1 requested all five expected phrases once in Firefox 162 and Chromium 156. Both identified the search field, reported no matches, 34 matches and one match, then announced the main landmark. Chromium also named the selected preview. Earlier, the count changed on screen while the reader missed updates. Explorer now filters immediately and waits 300 ms after the last input before announcing the count.

## Move between VersionCompare previews

Open `/kits/index.html#version-compare/vue/all/contrast`. Keep all four kits visible. Use Tab to move through the following controls.

1. Start on Compare kits. Tab through Code and Expand to enter the Kit95 preview. Check that the reader identifies the kit and framework. Continue through Local, Equal split and Shared to the slider named "Reveal local versus shared".
2. Press Right, then Left. Expect "51% local, 49% shared", then "50% local, 50% shared". Each key should produce one value. Focus should stay on the slider.
3. Tab to "Decrease local reveal by 5%" and press Space twice. Expect "45% local", then "40% local". Tab to "Increase local reveal by 5%" and press Space twice. Expect "45% local", then "50% local". Focus should stay on the button after each press.
4. Tab to Describe changes and press Space. Check that the reader reports the expanded state and that you can read "The ticket changed from teal to navy." Focus should stay on Describe changes.
5. Press Tab to reach the next kit's Code button. Repeat in Kit2000, KitXP and KitVista. Each slider should start at 50% local. Use Shift+Tab to check the reverse path.

For a standalone check, choose Code, then Open example in a new tab. With "Start new tabs at the live example" on, the address ends in `#example-contrast` for High contrast and `#example` for the original palette. Repeat the keys in steps 2 and 3. Record whether the result changes outside the preview.

The full [Explorer check](../apps/explorer/README.md#check-the-build) follows the tab order across the four previews for all six integrations. It checks focus and the text the control provides to a reader. Use a screen reader to check speech.

## Kit95 workbench

Run the [packed playground](../playground/README.md#compare-framework-adapters). Serve its production files on a device you control. Open **Adapters**, leave **Prefer static HTML** off, choose a framework and select a control from **Example**. Its accessible name is "Component example". Choose **Open in new tab** to test without the playground toolbar. In another theme the link reads **Open original**.

Run tasks 1 through 6 in HTML and React. Repeat them in Vue, Solid, Angular and Svelte. Run task 7 once per device. The print ticket uses the same HTML file in every framework. Record the framework every time. A framework can replace a focused node even when the page looks the same.

## Choose a setup

| Device        | Browser and screen reader      | Input                                  |
| ------------- | ------------------------------ | -------------------------------------- |
| Windows PC    | Firefox and Chrome with NVDA   | Keyboard, then Windows contrast themes |
| Mac           | Safari with VoiceOver          | Keyboard, then a trackpad              |
| iPhone        | Safari with VoiceOver          | Swipe, explore by touch and double tap |
| Android phone | Chrome with TalkBack           | Swipe, explore by touch and double tap |
| Linux PC      | Firefox and Chromium with Orca | Keyboard in focus mode                 |

Use the screen reader's controls to interact with a widget before testing individual keys. On a phone, use the actions the reader offers for that control. Record the spoken state and the action that produced it. A correct value on screen can still go unannounced.

Orca is a free screen reader for Linux. It can speak the focused control or send its text to a braille display. Speech logs show what Orca asked the synthesizer to say. Listen for interruptions and missing words on the device as well.

## Repeat these tasks

1. **TreeView**. Tab to Files. Move right to Letter.txt and down to Ticket.pdf. Return to Files with Left. Press Left again to collapse the branch. Alternate Right and Left five times. Listen for every state change. Focus must stay on Files and the reader must identify the two levels when you return to a child.
2. **Tabs**. Move between General and Paper. Check that the selected tab and its panel agree. Expect "Print in color." for General and "A4, portrait." for Paper.
3. **Select**. Open Paper and move to Letter. Cancel and check that A4 remains selected. Open it again and commit Letter. Confirm that the reader identifies the closed control and its new value.
4. **NumberInput**. Step Copies up and down. Enter a value with the keyboard. Check the displayed and spoken values after leaving the field. On a phone, check that the keyboard leaves the value and step buttons in reach.
5. **TokenField**. Find Ada Perez, add her and remove her. Check the suggestion, selection and removal announcements. Return to the input and type with a Japanese or Chinese input method. Use Enter to confirm a candidate. That key must not also select a person.
6. **VersionCompare**. Start at 50% local and focus the slider. Press Tab to reach Decrease. Press Space twice, with a pause after each press. Expect 45% local, then 40% local. Tab to Increase and press Space twice. Expect 45% local, then 50% local. Each step should announce the new value once. Focus must stay on the button. Return to the slider and press Right and Left. Expect 51% local and 50% local. On a touch screen, activate the same buttons and adjust the slider with the reader's gestures.
7. **Print ticket**. Choose Print ticket in the Example menu, then **Download HTML**. Open it offline, follow the section links, choose a paper size, change orientation and toggle duplex. Open print preview with background graphics disabled. Check the marks and text, then return to the form and reset it.

Switch back to the embedded preview to check focus against the selected theme. Try a contrast theme, 200% zoom and a narrow window. On a phone, rotate the screen with a picker open. Check that the selected value survives and that each control stays in reach.

## Return through stacked dialogs

In **Examples**, choose **Narrow (320px)** and **Open as modal dialog**. Type `sam`. Press Escape once to close the suggestions. Check that the name stays in the field. Move to **Close share access**, then press Ctrl+K or Command+K and search for the theme token inspector. Press Enter to open it. Escape should return to **Close share access** with the draft intact. Press Escape again to return to **Open as modal dialog**.

## Distinguish focus and selection

Try the gold selection in aiee and the pink selection in High Contrast. In Themes, check the selection ratios against the window and list. Both should reach 3:1. Open Select and move the highlight with the arrow keys. The dotted outline follows the active option. The solid line stays beside the current choice. Escape keeps that choice. Reopen the list, move to a different option and press Enter. Reopen it and check the line moved.

In TreeView, select a file and move focus to its parent. Check that you can still find the selected file. Repeat both tasks in a dark theme and with system contrast colors. For a right-to-left check, open the live preview in its own tab and set `dir="rtl"` on the `html` element in the browser inspector. Reverse Left and Right for TreeView. Check for the solid line at the start of the row in both directions. Record the theme and direction if a line disappears, overlaps the label or looks like the focus outline.

## Record one result per task

Copy this row for each combination you ran. Mark any other combination as untested. If the reader misses a state change, include the key sequence and the number of misses out of the total attempts. Use sample data and omit personal information from recordings.

| Revision | Device and OS | Browser and reader versions | Framework | Task and input | Observed focus, speech and value | Result   |
| -------- | ------------- | --------------------------- | --------- | -------------- | -------------------------------- | -------- |
|          |               |                             |           |                |                                  | Untested |

The [automated checks](../examples/README.md#release-checks) cover roles, geometry, keyboard actions and simulated touch. Record physical devices and listening tests separately.

## Check repeated slider announcements

Open the React VersionCompare preview with the original theme. Focus the range with Tab. Start at 50% local. Press Right, then Left, twelve times each. Leave time for speech to finish between keys. Repeat on the HTML preview. Count a second reading of the same pair of percentages as a repeat. Record missing or stale percentages separately.

Repeat with Kit2000 and Vue at `/kits/index.html#version-compare/vue/kit2000`. Use Open example and listen for a repeated value when Left returns the slider to 50%. The [four-kit test](workspace-checks.md#versioncompare-with-orca) logged one duplicate in Firefox that did not recur in the paired runs.

In Firefox 162 with Orca 48.1 on Linux, the range produced two accessible value notifications per key. A minimal React range with a changing `aria-valuetext` did the same. Orca sometimes discarded the older notification and sometimes spoke both. Removing the value text lost the comparison between the two images.

Kit95 keeps the native range and both percentages. React now replaces the text node in the visible percentage readout when the value changes. The step buttons use a separate live region. Check those buttons separately so a repeated slider value does not count as a second button announcement.

### Check step buttons separately

Open each live VersionCompare example at `#example` or `#example-contrast`. Start at 50%. Press Right, Left, Right and Left on the range. Tab to Decrease and press Space twice. Tab to Increase and press Space twice. Pause at least 1.3 seconds between actions. Expect 45%, 40%, 45% and 50% local on the buttons. The range should give both percentages and leave the button status empty.

On Linux, Orca's speech log contained one expected value for each of 48 button presses and 48 range changes. This run used desktop keystrokes with Firefox and Chromium across all six integrations. The log records speech requests. Listen separately for cutoffs and check faster sequences on the device.

The packed playground test checks focus, both percentages and the sequence of live region updates. It cannot tell whether a screen reader spoke them.

### High contrast in Explorer

We repeated the sequence above in the standalone HTML and Vue examples for Kit95, Kit2000, KitXP and KitVista. We sent desktop keystrokes on a private Xvfb display on Linux. We counted a key once if Orca 48.1 logged exactly one request for the expected phrase within 1.25 seconds. We checked both percentages on the range and the local percentage after Space.

| Browser                | Range changes | Button names on Tab | Changes after Space |
| ---------------------- | ------------: | ------------------: | ------------------: |
| Chromium 156.0.8078.79 |      32 of 32 |            16 of 16 |            32 of 32 |
| Firefox 162.0.1        |      32 of 32 |            16 of 16 |            32 of 32 |

Firefox requested "50% local, 50% shared" once for each Left press in Kit2000 with Vue. Keep checking for the [earlier duplicate in the original palette](workspace-checks.md#versioncompare-with-orca). These counts measure speech requests. They do not establish what a listener heard.

## Check focus while Firefox loads a preview

With Orca's automatic page reading enabled, choose **Adapters**, select **VersionCompare** and use **Open in new tab**. The address should end in `version-compare.html#example`. Press Tab as soon as the page opens. In the example, move through Local, Equal split and Shared to the slider. Press Right and Left. Listen for both percentages and check that focus stays on the slider.

Open **Accessibility**, clear **Start new tabs at the live example** and choose **Done**. Repeat the test. Open a fresh tab for each run. Record whether Orca continues reading past the focused control. Restore the setting when you finish. For automated tests, send keys through the desktop as well as the browser. Firefox can receive a browser test key without Orca receiving the keyboard event that interrupts reading.

In Firefox 162 with Orca 48.1, the unfragmented page could finish reading on the last button or an empty status bar. Firefox exposed the example's empty `output` element as that status bar. Removing it alone left the race in place. The live example link now targets the main landmark. Orca starts at the heading and skips automatic full-page reading for that navigation. Kit95 leaves focus changes to the browser and the reader.
