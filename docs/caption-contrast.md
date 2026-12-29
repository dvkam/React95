# Caption button contrast

All 192 samples cleared 4.5:1. Each cell gives the lowest measured ratio for the symbol in the original theme. The check compares unrounded values to the threshold.

| Engine                 | KitXP help | KitXP close | KitVista help | KitVista close |
| ---------------------- | ---------: | ----------: | ------------: | -------------: |
| Chromium 156.0.8078.79 |    4.586:1 |     4.855:1 |       5.413:1 |        4.640:1 |
| Firefox 162.0.1        |    4.596:1 |     4.882:1 |       5.413:1 |        4.734:1 |
| WebKit 27.2            |    4.596:1 |     4.882:1 |       5.413:1 |        4.734:1 |

Each engine rendered the help `?` and close `×` symbols in active and inactive captions at 100% and 200% CSS zoom. The check used desktop and coarse pointer emulation, both at rest and with the mouse over each button. The browser reported the hover state. No kit CSS changed.

For each screenshot, the check replaces the symbols with spaces and captures the background again. It verifies that the button bounds, foreground color and hover state stay the same. It samples pixels where a channel moved more than eight levels toward the foreground, then compares the computed text color with the background beneath each sampled pixel using WCAG relative luminance. This measures the gradient behind the symbols with the browser's fonts and rendering settings. Other fonts and physical devices can give different results.

## Reproduce the check

Use Node 26 and the Playwright browsers for the HTML example in the packed examples directory. Set `CHROMIUM_PATH` to an installed executable if needed. Run this command at the workspace root, with paths to your examples and tarballs.

```sh
node scripts/check-caption-contrast.mjs ../kit-apps ../kitxp-0.1.0.tgz ../kitvista-0.1.0.tgz > ../caption-results.json
```

The JSON records each archive's SHA-256 digest, browser version, minimum ratios and all samples. The script exits with an error if any ratio falls below 4.5:1.
