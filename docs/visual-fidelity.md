# How the four kits match Windows dialogs

Use the original theme to compare a kit with its Windows release. Open [Kit Explorer](../apps/explorer/), select all four designs and start with Window. Compare Tabs, Checkbox and Slider under the same browser settings. Each kit supplies the styles. Switching adapters should leave the geometry unchanged.

## Windows 95 and Windows 2000

Marcin Wichary's GUIdebook captures of [Run in Windows 95](https://guidebookgallery.org/pics/gui/system/features/run/win95.png) and [Run in Windows 2000 Professional](https://guidebookgallery.org/pics/gui/system/features/run/win2000pro.png) show the same 347 px dialog. Both captions occupy rows 3 through 20. Both use a 16 by 14 px Close button and a 75 by 23 px Cancel button.

Kit95 uses a `#c0c0c0` face and a `#000080` caption. At the top and left of a window a `#dfdfdf` pixel sits outside a white pixel. At the bottom and right a black pixel sits outside a `#808080` pixel. Load the updated theme and component styles together. The original theme's JavaScript values and CSS fallbacks use the same colors.

Kit2000 uses a warmer `#d4d0c8` face. Its active caption starts at `#0a246a`. White on the pale end, `#a6caf0`, gives only 1.70:1 contrast. The kit reserves that color for the space after the title. A long title can take up the entire space. The gradient reverses in right-to-left layouts.

[Display Properties in Windows 95](https://guidebookgallery.org/pics/gui/settings/display/win95.png) and [Windows 2000](https://guidebookgallery.org/pics/gui/settings/display/win2000pro.png) show an 11 by 21 px horizontal slider thumb that points down. The [Windows 95 volume control](https://guidebookgallery.org/pics/gui/applications/multimedia/volume/win95-1-1.png) has a rectangular vertical thumb. Only a slider with marks needs extra space for labels.

For compact desktop captions, place the title and caption buttons in the header and put the content pane immediately after it. The transparent button edges extend into the frame and the padding above the content. Standalone headers keep room for the whole target.

## Windows XP Professional

[About Windows](https://guidebookgallery.org/pics/gui/interface/dialogs/aboutgui/winxppro.png) identifies build 2600.xpclient.010817-1148. [Appearance](https://guidebookgallery.org/pics/gui/settings/appearance/winxppro-1-2.png) calls the Luna scheme "Default (blue)".

- [Mouse Properties](https://guidebookgallery.org/pics/gui/settings/mouse/winxppro-1-1.png) and [Run](https://guidebookgallery.org/pics/gui/system/features/run/winxppro.png) show a 29 px title area. KitXP previously used 34 px. The brightest blue band runs along the top edge. The selected tab has a 3 px orange lip. A blue inset marks the default command. A warm inset marks hover.
- [Pointer Options](https://guidebookgallery.org/pics/gui/settings/mouse/winxppro-1-3.png) and [Keyboard](https://guidebookgallery.org/pics/gui/settings/keyboard/winxppro-1-1.png) show 13 px indicators and a green tip on the slider thumb. The kit draws them in CSS. The track is 4 px thick.
- The [desktop](https://guidebookgallery.org/pics/gui/desktop/full/winxppro.png) has a 30 px taskbar with a narrow highlight along the top. The kit keeps that minimum height. It darkens inactive captions and the [calendar's weekday strip](https://guidebookgallery.org/pics/gui/settings/timedate/winxppro-1-1.png) for white text.

## Windows Vista Ultimate

The Collection Book's [Vista gallery](https://www.thecollectionbook.info/gallery/?f=/windows/nt%20kernel/windows%20vista/6.0.6000.16386/english/ultimate/x86) covers build 6.0.6000.16386. JPEG compression makes color samples approximate.

| Mode  | Reference                                                                                                                                                                  | Fine pointer layout at a 16 px root size                                                                                                             |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Basic | [Ease of Access at sign in](https://www.thecollectionbook.info/gallery/galleries/windows/nt%20kernel/windows%20vista/6.0.6000.16386/english/ultimate/x86/screen%20039.jpg) | The client starts 8 px in and 28 px down. The Close face measures 28 by 18 px and sits below the top edge.                                           |
| Glass | [Phone and Modem Options](https://www.thecollectionbook.info/gallery/galleries/windows/nt%20kernel/windows%20vista/6.0.6000.16386/english/ultimate/x86/screen%20100.jpg)   | A 7 px side frame surrounds the client. The caption and top border take 27 px. The 42 by 18 px Close face meets the top edge and joins its neighbor. |

KitVista opens in Basic. To [enable glass](../packages/kitvista/), import `kitvista/glass.css` after the window styles and set `data-kitvista-glass="true"` on the original theme container. The content stays opaque. Forced colors, reduced transparency or missing browser support keep the opaque frame. The diagonal reflections follow the CSS box. Windows draws its own glass through the [Desktop Window Manager](https://learn.microsoft.com/en-us/windows/win32/dwm/customframe).

Microsoft's [System Properties example](https://learn.microsoft.com/en-us/windows/win32/uxguide/images/vis-layout-image39.png) shows the sharp transition halfway down a command button, the cyan inset on the default command and square tabs. The [layout guide](https://learn.microsoft.com/en-us/windows/win32/uxguide/vis-layout) gives a standard command size of 75 by 23 relative pixels. The guide covers several Windows versions. We used the Vista captures to distinguish the frames.

## What we measured

We rendered a 404 px wide Mouse Properties window at the viewport origin in Chromium 156 on Linux, at one device pixel per CSS pixel. We compared the [frozen build](https://github.com/dvkam/React95/tree/9da6a67860b01d4cba043837159d3721e506532c) and the updated kits with the same archived captures. The numbers are mean absolute errors per red, green or blue channel on a scale of 0 to 255. Lower means a closer match in the sampled strip.

The table tracks [the first visual pass](https://github.com/dvkam/React95/pull/245), [the previous captions](https://github.com/dvkam/React95/pull/247) and the current build. All four builds use the same reference files and coordinates.

| Reference                                                                               | Sample                                   | Frozen | First pass | Previous | Current |
| --------------------------------------------------------------------------------------- | ---------------------------------------- | -----: | ---------: | -------: | ------: |
| [Windows 95](https://guidebookgallery.org/pics/gui/settings/mouse/win95-1-1.png)        | Column 225, rows 0 through 25            | 65.385 |      0.000 |    0.000 |   0.000 |
| [Windows 2000](https://guidebookgallery.org/pics/gui/settings/mouse/win2000pro-1-1.png) | Row 4, columns 5 through 349             | 42.281 |      3.614 |    0.905 |   0.000 |
| [Windows XP](https://guidebookgallery.org/pics/gui/settings/mouse/winxppro-1-1.png)     | Column 225, rows 0 through 28            | 18.816 |      2.046 |    0.851 |   0.000 |
| Vista Basic                                                                             | Mean color per row, offsets 2 through 26 | 25.691 |      3.186 |    1.457 |   0.072 |

Count from zero at the outer frame. For Vista, average columns 230 through 529 at screen rows 102 through 126 in the Ease of Access capture. In the kit, average columns 130 through 299 relative to the frame. These strips avoid text. The figures describe only the sampled parts of the frame and caption. They cannot score the rest of the dialog, fonts or glass.

Kit2000 uses one repeating gradient per color channel to reproduce the integer steps in the original blue fade. The fade reaches its midpoint 18 px before the center of the header. Long titles displace the pale half. White text at the midpoint measures 4.509:1, down from 4.881:1 in the previous build. The [contrast check](caption-contrast.md) uses the unrounded ratio. KitXP anchors the light and dark bands to the caption edges so they stay in place when the title wraps.

Vista Basic uses translucent bands over the theme color. Exact equality is impossible with these sample widths. For example, the first red row sums to 48,248 over 300 reference pixels. The same mean over 170 pixels would require a sum of 27,340.533. Each channel sum is an integer. Rounding each required sum to its nearest integer gives a theoretical minimum mean error of 0.000614 across the 75 row and channel pairs.

### Full captions

How much of a caption matches when we include the title, buttons, corners and frame? We compared every RGB triplet at its original position. We used the same reference rectangles for all four builds. The error columns use the same units as the strips above. The last column counts identical pixels in the current build.

| Kit            | Rectangle | Frozen | First pass | Previous | Current |    Exact pixels |
| -------------- | --------- | -----: | ---------: | -------: | ------: | --------------: |
| Kit95          | 404 × 21  | 67.050 |     16.507 |   16.507 |  16.507 |  7,409 of 8,484 |
| Kit2000        | 404 × 21  | 48.225 |     17.203 |   15.266 |  14.652 |  7,223 of 8,484 |
| KitXP          | 404 × 29  | 32.468 |     15.870 |   14.934 |  14.493 | 6,329 of 11,716 |
| KitVista Basic | 506 × 28  | 33.710 |     11.836 |   10.618 |   9.791 | 5,395 of 14,168 |

Start at the upper left of Mouse Properties. For Vista, start at screen pixel 100, 100. We rendered "Ease of Access" at the reference width with a single Close button. The reference has an icon that shifts the title. We counted that difference. JPEG compression also changes individual pixels, so Vista's exact count cannot tell us how many pixels would match a lossless capture.

We also measured the full caption in the 347 px wide Run dialog. Kit2000 improved from 9.979 to 8.673 and KitXP improved from 9.490 to 9.038. Kit95 stayed at 9.269. This second dialog has a shorter title and a narrower caption.

Keep inaccessible details out of the target. For example, the new Vista shading reduced the contrast of an inactive caption to 4.496:1 in Chromium. We kept the previous inactive shading. The [contrast check](caption-contrast.md) measured 4.761:1 or better for Vista titles after that change.

### Cancel button

The [measurement script](../scripts/measure-window.mjs) renders a 75 px wide Cancel button. It samples a column 7 px inside the rendered button. In the reference images, it reads column 245 in Windows 95 and 2000, column 246 in XP and column 272 in Vista. For each reference row it takes the nearest corresponding row of the kit button, including the first and last rows. This compares the colors independently of the extra height for pointer targets.

| Kit      | Reference height | Frozen height | Updated height | Frozen color error | Updated color error |
| -------- | ---------------: | ------------: | -------------: | -----------------: | ------------------: |
| Kit95    |            23 px |         36 px |          26 px |              9.043 |               0.000 |
| Kit2000  |            23 px |         25 px |          24 px |              0.000 |               0.000 |
| KitXP    |            21 px |         28 px |          24 px |              4.603 |               1.032 |
| KitVista |            21 px |         30 px |          26 px |              2.143 |               0.905 |

### Reproduce the comparison

Use the [packed examples](releases.md#check-all-four-kits) and Chrome. For a separate Chromium installation, set `CHROMIUM_PATH` to the browser executable. Save the original images linked above at their native sizes in a local directory outside the checkout. Use the three Mouse Properties captures as `kit95.png`, `kit2000.png` and `kitxp.png`. Save Vista's Ease of Access capture as `kitvista.jpg` and Microsoft's System Properties example as `kitvista-control.png`. Each kit needs only its own references.

For the optional Run comparison, save [Windows 95](https://guidebookgallery.org/pics/gui/system/features/run/win95.png), [Windows 2000](https://guidebookgallery.org/pics/gui/system/features/run/win2000pro.png) and [Windows XP](https://guidebookgallery.org/pics/gui/system/features/run/winxppro.png) as `kit95-run.png`, `kit2000-run.png` and `kitxp-run.png`.

```sh
node scripts/measure-window.mjs ../kit-apps ../references \
  ../candidates/kit95-0.1.0.tgz ../candidates/kit2000-0.1.0.tgz \
  ../candidates/kitxp-0.1.0.tgz ../candidates/kitvista-0.1.0.tgz
```

Pass a second set of archives to compare revisions in one run. Each JSON line records the browser version, SHA-256 digests of the inputs, the original strip and button measurements and the full caption result. The optional Run result appears as `runCaption`. The script checks image dimensions. Check that the reference and control digests for a kit match across revisions. Use the archive digest to identify each build. Keep the viewport origin fixed. Subpixel rounding and gradient dithering can shift the last decimal places.

## Where the web controls differ

The [caption checks](caption-contrast.md) require 24 px targets on desktop and 44 px targets on coarse pointers. The checks cover long titles, both reading directions and 200% CSS zoom on the buttons. KitXP uses a 12 px floor for body text. KitVista uses 14 px at the default root size. The browser resolves the [font stacks](https://learn.microsoft.com/en-us/windows/win32/uxguide/vis-fonts) locally. The packages include no fonts or artwork taken from these captures.

Before release, [check the actual fonts and display scale](windows-checks.md) on Windows. Use a licensed installation of the corresponding historical release to [collect original system metrics](kit-workspace.md#verify-measurements-on-windows). Repeat the [device checks](device-checks.md) on real hardware. The archive comparison and browser tests cannot establish either result.
