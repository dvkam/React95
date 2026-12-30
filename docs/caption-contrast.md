# Caption contrast and size

All 512 symbol samples and 104 title samples cleared 4.5:1. Each cell gives the lowest measured ratio for the original theme. The test compares unrounded values to the threshold.

| Engine                 | Kit      |   Title |     Help |    Close |
| ---------------------- | -------- | ------: | -------: | -------: |
| Chromium 156.0.8078.79 | Kit95    | 4.952:1 | 11.542:1 | 11.542:1 |
| Chromium               | Kit2000  | 4.509:1 |  5.317:1 | 13.656:1 |
| Chromium               | KitXP    | 4.724:1 |  5.394:1 |  5.090:1 |
| Chromium               | KitVista | 4.761:1 |  5.733:1 |  5.195:1 |
| Firefox 162.0.1        | Kit95    | 4.952:1 | 11.542:1 | 11.542:1 |
| Firefox                | Kit2000  | 4.509:1 |  5.317:1 | 13.656:1 |
| Firefox                | KitXP    | 4.668:1 |  5.865:1 |  5.090:1 |
| Firefox                | KitVista | 4.813:1 |  5.733:1 |  5.334:1 |
| WebKit 27.2            | Kit95    | 4.952:1 | 11.542:1 | 11.542:1 |
| WebKit                 | Kit2000  | 4.509:1 |  5.317:1 | 13.656:1 |
| WebKit                 | KitXP    | 4.724:1 |  5.462:1 |  5.066:1 |
| WebKit                 | KitVista | 4.775:1 |  5.733:1 |  5.334:1 |

Each engine rendered active and inactive captions. The test put a short title in a 360 px window and a wrapping title in a 218 px window. It checked both reading directions, line count, overlap with the buttons and horizontal overflow. It also checked the height of each short caption and the width of the Close button against the [reference dimensions](visual-fidelity.md).

The button test covered Help `?` and Close `×` at 100% and 200% CSS zoom, at rest and on hover. It required at least 24 by 24 CSS pixels per target on desktop and 44 by 44 with coarse pointer emulation. We repeated the Kit95 desktop test at 24 and 32 px root font sizes. With fixed button dimensions, the Help symbol crossed the bevel and contrast fell to 1.31:1. Scaling the minimum dimensions with the font kept it above 11.54:1. Chromium also rendered Vista glass. Firefox and WebKit kept Basic when the transparency query did not match. The script checks the fallback and counts glass samples only when the effect is active.

The test takes two screenshots. It replaces the symbols with spaces or makes the title text transparent for the second capture. It finds pixels where at least one channel moved more than eight levels toward the foreground. It compares the computed foreground with the background beneath each of these pixels using WCAG relative luminance. Fonts and physical devices can change the results. Test glass against your own page background.

## Reproduce the check

Use Node 26 and the Playwright browsers for the HTML example in the [packed examples directory](releases.md). Set `CHROMIUM_PATH` to an installed executable if needed. Run this command at the workspace root with paths to your examples and tarballs.

```sh
node scripts/check-caption-contrast.mjs ../kit-apps \
  ../kit95-0.1.0.tgz ../kit2000-0.1.0.tgz \
  ../kitxp-0.1.0.tgz ../kitvista-0.1.0.tgz > ../caption-results.json
```

The JSON records each archive's SHA-256 digest, browser version, minimum ratios and all samples. The script exits with an error if any ratio falls below 4.5:1.
