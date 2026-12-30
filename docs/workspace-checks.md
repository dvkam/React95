# Checks for the four 0.1.0 candidates

The [latest visual comparisons](visual-fidelity.md#full-captions), [Explorer transfer numbers](explorer-transfer.md) and [Orca high contrast results](device-checks.md#high-contrast-in-explorer) follow the run below. [Native Windows checks](windows-checks.md) and physical device testing remain open.

## First visual pass

We tested [b3d79ce](https://github.com/dvkam/React95/tree/b3d79cebd83c8cbf94f61bf5bb5bc99af7bfaba1) locally with Node 26.13.0 and pnpm 12.31.0. The checks cover Kit95, Kit2000, KitXP and KitVista. The candidates still need device testing and a publication decision.

Compared with [the frozen version](https://github.com/dvkam/React95/pull/244), the packages kept the same file paths. All 1,328 declaration files matched byte for byte. Of 1,300 JavaScript files, only Kit95's original palette changed. See the [archived dialogs and measurements](visual-fidelity.md) for the visual differences.

A clean offline build of this commit with the frozen lockfile reproduced all four archive checksums. Lint, formatting, TypeScript and 1,969 tests passed.

## Packages and examples

The [release checks](releases.md#check-all-four-kits) passed in Chromium 156, Firefox 162 and WebKit 27.2 on Linux. We tested 34 families in plain JavaScript, React, Vue, Angular, Solid and Svelte.

- Kit2000, KitXP and KitVista each matched Kit95 on 204 renderer paths and 314 declarations after accounting for the kit name. A fresh offline install loaded all 136 vanilla modules without framework peers.
- The [mixed page](../internal/contracts/) checked six controls in all four designs. The [stylesheet tests](packed-styles.md) covered each family in both palettes, fine and coarse pointers, both import orders and 25,350 nested theme pairs across the three engines.
- The gallery checked keyboard actions and form state. React hydrated all 34 families in each kit. The other five integrations ran their [server attachment tests](../examples/server-controls.md).
- [Kit Explorer](../apps/explorer/) opened 816 examples per engine under `/kits/`. A separate check compared the Code dialog with the files used to build the examples. The Kit95 workbench checked 204 live examples per engine.

The [Explorer comparison](explorer-transfer.md) used 670,856 of 690,000 gzip bytes, including HTTP headers. The Kit95 workbench used 1,426,035 of 1,500,000 bytes across its six cached routes. Quick reference used 631,567 of 772,688. The [NumberInput benchmark](kit-transfer.md) covers a separate application with all four packages on one page.

## Keyboard latency

We tested the standalone [Explorer](../apps/explorer/) examples for Tabs and NumberInput. Each measurement used a new Chromium 156 page, two warmup keys and 20 measured keys. We repeated it three times per kit and integration. For Tabs we switched between General and Paper. For NumberInput we stepped between 2 and 3. The table gives the range of 95th percentiles across the six integrations. The last column counts samples that took more than one frame callback.

| Library  |            Tabs |     NumberInput | Late frames out of 720 |
| -------- | --------------: | --------------: | ---------------------: |
| Kit95    | 15.2 to 15.6 ms | 15.2 to 15.6 ms |                      0 |
| Kit2000  | 15.2 to 15.7 ms | 15.3 to 16.5 ms |                      0 |
| KitXP    | 15.2 to 15.6 ms | 15.3 to 16.0 ms |                      0 |
| KitVista | 15.3 to 15.8 ms | 15.3 to 16.0 ms |                      0 |

Timing starts at keydown and ends at the first animation frame callback that sees the expected selection or value on the focused control. It excludes painting and display latency. We used the same [keyboard probe](../scripts/control-budgets.mjs) as the Kit95 [Artwork benchmark](../examples/README.md). The Kit95 Artwork run also covers FilterBar, VersionCompare, TokenField and PresenceGroup. Its 4,320 samples with gzip and Brotli all reached the expected state on the first frame callback. The highest 95th percentile was 16.4 ms.

Build [Kit Explorer](../apps/explorer/) first. Use an idle machine with `CHROMIUM_PATH` set to the installed Chromium executable. Run the measurement from the repository root.

```sh
node scripts/measure-explorer-input.mjs ../kit-apps > ../keyboard.jsonl
```

Group the samples by kit, integration and component. Sort the 60 times in each group and take the 57th value for the 95th percentile. Count samples with `frames` greater than one to check for late frames.

## Accessibility checks

Axe-core 4.14.1 reported no violations in four Explorer views and 1,632 preview frames in Chromium. It left 762 contrast checks, 144 label checks and 16 reminders to inspect frames. We tested the frames separately.

We checked the flagged targets across all six integrations in each browser. Of 840 distinct targets per browser, 32 sat behind an open dialog. For the other 808, the lowest measured contrast was 5.09:1 in Chromium and Firefox and 5.07:1 in WebKit, rounded to two decimal places. All 144 label checks matched the expected button role and accessible name in each engine.

The [caption checks](caption-contrast.md) covered 512 symbols and 104 titles. The lowest ratio for the titles was 4.668:1 in Firefox on KitXP. The tests used the fonts available on Linux. Repeat the checks with the fonts and backgrounds of your application.

## VersionCompare with Orca

We used desktop keystrokes on a private Xvfb display with Orca 48.1. We opened the standalone VersionCompare examples in the original palette, in plain HTML and all five frameworks. We ran one browser at a time with the other browser tests stopped. The table counts events where Orca logged the expected phrase once within 1.25 seconds.

| Browser      | Slider values | Button names | Changes after Space |
| ------------ | ------------: | -----------: | ------------------: |
| Chromium 156 |      96 of 96 |     48 of 48 |            96 of 96 |
| Firefox 162  |      95 of 96 |     48 of 48 |            96 of 96 |

Firefox logged the expected phrase for every key. In the Kit2000 Vue example, one Left Arrow press produced two identical requests for "50% local, 50% shared" about 23 ms apart. Orca processed two accessible value events. The slider retained focus and had the correct value.

We replayed this example in three fresh Firefox sessions per build, alternating the order of the frozen and updated versions. We sent 40 arrow keys per session. Both versions logged the expected phrase once for all 120 arrow keys. The example HTML, JavaScript and Vue runtime were identical. We could not reproduce the duplicate or establish its cause. Keep this case on the device checklist.

We moved the slider one step right and left twice in the full run. We pressed Tab to reach Decrease, pressed Space twice, then repeated the sequence for Increase. The test checked the value after each key, the active slider on arrow presses, the button name on focus and the live status after each button press. The log shows speech requests. It cannot verify pronunciation, interruptions or what a listener heard.

## Before publication

Follow the [device checklist](device-checks.md). NVDA, VoiceOver, TalkBack and physical touch devices remain untested. Check the narrow DatePicker in particular. A seven-column calendar can leave about 37 CSS pixels per day at a 320-pixel viewport width.

Compare the designs with the intended Windows versions on the target systems. Review names, asset licenses and publisher access before releasing each package. Use the [Explorer](explorer-transfer.md) and [consumer](kit-transfer.md) measurements for their respective routes.
