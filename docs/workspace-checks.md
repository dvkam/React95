# Checks for the four 0.1.0 candidates

We tested [2df9f7d](https://github.com/dvkam/React95/tree/2df9f7da1a372885f6c89995a72f323bf323d593) locally with Node 26.13.0 and pnpm 12.31.0. The checks cover Kit95, Kit2000, KitXP and KitVista. The candidates still need device testing and a publication decision.

## Packages and examples

The [release checks](releases.md#check-all-four-kits) passed in Chromium 156, Firefox 162 and WebKit 27.2 on Linux. We tested 34 families in plain JavaScript, React, Vue, Angular, Solid and Svelte.

- Each new kit matched Kit95 on 204 renderer paths and 314 declarations after accounting for the kit name. A fresh offline pnpm install loaded all 136 vanilla modules with no framework installed.
- The [mixed page](../internal/contracts/) checked six controls in all four designs. The [stylesheet tests](packed-styles.md) covered each family in both palettes, both import orders and 25,350 nested theme pairs across the three engines.
- The gallery checked keyboard actions and form state. React hydrated all 34 families in each kit. The other five integrations ran their [server attachment tests](../examples/server-controls.md).
- [Kit Explorer](../apps/explorer/) opened 816 examples per engine under `/kits/`. A separate check compared the Code dialog with the files used to build the examples. The Kit95 workbench checked 204 live examples per engine.

## Keyboard latency

We tested the standalone [Explorer](../apps/explorer/) examples for Tabs and NumberInput. Each measurement used a new Chromium 156 page, two warmup keys and 20 measured keys. We repeated it three times per kit and integration. For Tabs we switched between General and Paper. For NumberInput we stepped between 2 and 3. The table gives the range of 95th percentiles across the six integrations. The last column counts samples that took more than one frame callback.

| Library  |            Tabs |     NumberInput | Late frames out of 720 |
| -------- | --------------: | --------------: | ---------------------: |
| Kit95    | 14.9 to 15.1 ms | 15.0 to 15.7 ms |                      0 |
| Kit2000  | 14.9 to 15.3 ms | 14.9 to 15.3 ms |                      0 |
| KitXP    | 14.8 to 15.2 ms | 14.8 to 15.5 ms |                      0 |
| KitVista | 13.9 to 15.2 ms | 15.0 to 15.2 ms |                      0 |

Timing starts at keydown and ends at the first animation frame callback that sees the expected selection or value on the focused control. It excludes painting and display latency. We used the same [keyboard probe](../scripts/control-budgets.mjs) as the Kit95 [Artwork benchmark](../examples/README.md). The Kit95 Artwork run also covers FilterBar, VersionCompare, TokenField and PresenceGroup. Its 4,320 samples with gzip and Brotli all reached the expected state on the first frame callback. The highest 95th percentile was 15.5 ms.

Build [Kit Explorer](../apps/explorer/) first. Use an idle machine with `CHROMIUM_PATH` set to the installed Chromium executable. Run the measurement from the repository root.

```sh
node scripts/measure-explorer-input.mjs ../kit-apps > ../keyboard.jsonl
```

Group the samples by kit, integration and component. Sort the 60 times in each group and take the 57th value for the 95th percentile. Count samples with `frames` greater than one to check for late frames.

## Accessibility checks

Axe-core 4.14.1 reported no violations in four Explorer views and 1,632 preview frames in Chromium. It left 792 contrast checks, 144 label checks and 16 reminders to inspect frames. We tested the frames separately.

We sampled the rendered backgrounds behind the flagged text and symbols. The lowest ratio among 844 visible Chromium targets was 4.61:1, rounded to two decimal places. For the 138 targets in the plain JavaScript previews, the lowest ratios were 4.79:1 in Firefox and 4.76:1 in WebKit. The 32 excluded targets repeated links behind open dialogs. All 144 symbol buttons exposed the expected name and role. See the [caption measurements](caption-contrast.md) for additional states.

## VersionCompare with Orca

An initial run with other tests active matched 471 of 480 events. The four affected combinations matched all 40 events on retry. We then repeated the full test with keystrokes delivered to the desktop. During setup, two extra Tab presses after an example moved Firefox focus into its toolbar. We removed those presses between examples in Firefox and restarted its run.

The last run used desktop keystrokes on a private Xvfb display with Orca 48.1. We opened the standalone VersionCompare examples in the original palette, in plain HTML and all five frameworks. We ran one browser at a time with the other browser tests stopped. The table counts events where Orca logged the expected phrase once within 1.25 seconds.

| Browser      | Slider values | Button names | Changes after Space |
| ------------ | ------------: | -----------: | ------------------: |
| Chromium 156 |      96 of 96 |     48 of 48 |            96 of 96 |
| Firefox 162  |      96 of 96 |     48 of 48 |            96 of 96 |

We moved the slider one step right and left twice. We pressed Tab to reach Decrease, pressed Space twice, then repeated the sequence for Increase. The test checked the value after each key, the active slider on arrow presses, the button name on focus and the live status after each button press. The log shows speech requests. It cannot verify pronunciation, interruptions or what a listener heard.

## Before publication

Follow the [device checklist](device-checks.md). NVDA, VoiceOver, TalkBack and physical touch devices remain untested. Check the narrow DatePicker in particular. A seven-column calendar can leave about 37 CSS pixels per day at a 320-pixel viewport width.

Compare the designs with the intended Windows versions on the target systems. Review names, asset licenses and publisher access before releasing each package. Use the [Explorer](explorer-transfer.md) and [consumer](kit-transfer.md) measurements for their respective routes.
