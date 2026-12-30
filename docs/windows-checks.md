# Check fonts and display scale on Windows

Run this check on a Windows desktop with Node 26 and a current copy of Edge or Chrome. It opens the standalone HTML print dialog for each kit in a visible browser. It uses the original themes and Vista Basic. It reads the monitor scale through the browser and leaves the display settings alone.

## Prepare the previews

If you have the source, [build Kit Explorer](../apps/explorer/README.md#build-the-site). Keep the packed examples directory. The script uses its copy of Playwright. You can skip the preview server.

If you have a prebuilt archive, extract it and open PowerShell in the folder that contains `scripts` and `playground-dist`. If the archive includes `node_modules/playwright-core`, skip installation. Otherwise install the driver used by the HTML example.

```powershell
npm.cmd install --no-save --ignore-scripts playwright-core@1.66.1
```

The script reads `playground-dist/kits` by default. To use another build, pass `--site` with the directory that contains `html` and `styles`. Playwright answers the browser's localhost requests with those files. It grants the temporary browser session permission to read screen details for that origin.

## Check one scale at a time

1. In Windows Settings, open System, then Display. Select the monitor where the browser opens. Set Scale to 100%. Keep the recommended resolution. Use a mouse, standard text size and a regular Windows theme.
2. Run the command below. For a source build, insert `../kit-apps` after the script name. To check Chrome, add `--browser chrome`. Edge is the default.

   ```powershell
   node scripts/check-windows.mjs --scale 100 --out ../edge-100
   ```

3. Keep the browser on that monitor at 100% page zoom. The script closes it after the fourth dialog. Change **Scale** in Windows to 125%, then run the command again with `--scale 125 --out ../edge-125`. Repeat at 150% and 200% where available. Choose a new output directory each time. Restore your previous scale when you finish.

The `--scale` argument states the expected percentage. A passing run at 125% requires both the current monitor and the page to report 1.25 device pixels per CSS pixel. A browser zoom change can raise the page ratio alone.

## Review the report and images

Open `report.json`. Check the Windows build, browser version, locale and window position. Save the source revision, Windows edition, display resolution, text size and ClearType setting with the results.

The script asks Chromium's `CSS.getPlatformFontsForNode` which fonts drew the word "Print" in the caption and on the button. The `fonts` entries include the family name, PostScript name and glyph count. The separate `fontFamily` field records the CSS list. Kit95 inherits Arial in this preview. It does not load the optional MS Sans Serif files.

| Kit      | Caption font | Print button font | Caption height in CSS pixels |
| -------- | ------------ | ----------------- | ---------------------------: |
| Kit95    | Arial        | Arial             |                           18 |
| Kit2000  | Tahoma       | Tahoma            |                           18 |
| KitXP    | Trebuchet MS | Tahoma            |                           28 |
| KitVista | Segoe UI     | Segoe UI          |                           27 |

The check reports unexpected fonts, scale or caption height. It checks that both labels fit on one line and that Close and Print each have a target of at least 24 by 24 CSS pixels. It also checks that Shift+Tab moves keyboard focus from Reset to Print. The target includes transparent edges. A smaller painted button can still pass.

View each pair of PNG files at actual size. Compare the frame corners, caption, Close symbol and button edges with the [reference dialogs](visual-fidelity.md). In the focus image, check that the dotted outline surrounds the label without touching the letters. Record clipping or uneven edges by kit, browser and scale. The script checks focus and geometry. A reviewer still needs to judge the pixels.

These captures show how a current Windows browser renders the kits. Collect [system metrics on the original Windows releases](kit-workspace.md#verify-measurements-on-windows) separately.

For [keyboard and screen reader checks](device-checks.md), open Explorer in a regular browser session. The capture script closes its browser after the fourth dialog. It cannot verify speech or the effects of manual browser zoom.

## Check a repeat capture

Keep the first eight images and their report together. Repeat the run on the same display with the same OS, browser build, fonts, text settings and scale. Use a new destination.

```powershell
node scripts/check-windows.mjs --scale 100 --baseline ../edge-100 --out ../edge-100-repeat
```

A baseline must have passed and match the mode, operating system release, browser, browser version, capture arguments and requested scale. The script compares the decoded pixels of each window and focus image. A different size or even one changed pixel fails the check. The report lists the changed pixel count and the largest channel difference, or both sizes when they differ.

The capture requests a full repaint with `--disable-partial-raster`. In Linux diagnostics, reusing part of a previous frame sometimes changed a color channel by one level at a rounded corner after focus moved. Review differences at native resolution. Repeating an image exactly on one machine tests rendering stability. It cannot establish a match to historical Windows. Use the [archived dialog measurements](visual-fidelity.md#full-captions) for that comparison.

## Test the script on Linux

```sh
CHROMIUM_PATH=/usr/bin/chromium node scripts/check-windows.mjs ../kit-apps --diagnostic --out ../linux-check
```

This mode runs headless and records the local fallback fonts. It requires rendered glyphs but skips the Windows font names. The report marks the run as a diagnostic. Keep these results separate from the Windows measurements.
