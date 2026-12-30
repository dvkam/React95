# How the controls compare with Windows

The [control measurement script](../scripts/measure-control-fidelity.mjs) mounts Tabs, Checkbox, Radio, Slider and Button through each archive's DOM adapters. It loads the packed original theme and `controls.css`. KitVista uses Basic. The [window comparison](visual-fidelity.md) covers captions and a single column of the Cancel button.

We measured the [build in pull request 248](https://github.com/dvkam/React95/pull/248) in Chromium 156.0.8078.79 on Linux. We used a 404 × 360 viewport, one device pixel per CSS pixel, a 16 px root and a fine pointer. The page uses 12 px Arial with a sans serif fallback. The kits set their own control fonts. The current caption changes left all 44 control measurements unchanged. Repeating the test gave identical results.

## Color differences

Each number is the mean absolute difference per red, green or blue channel on a scale of 0 to 255. Zero means that every sampled color matched. For each pixel in the reference, the script takes the nearest corresponding rendered pixel. It aligns the first and last pixels along each axis. This keeps both edges in the comparison when the kit draws a larger control. The size table below records those differences separately.

| Sample           |  Kit95 | Kit2000 |  KitXP | KitVista Basic |
| ---------------- | -----: | ------: | -----: | -------------: |
| Selected tab     | 16.251 |  20.926 | 26.700 |         26.694 |
| Inactive tab     | 24.988 |  28.045 | 40.105 |         29.394 |
| Checked checkbox | 19.858 |  20.227 | 14.217 |         27.020 |
| Empty checkbox   |  2.071 |   2.440 |  1.282 |         12.763 |
| Selected radio   | 30.472 |  20.759 | 25.361 |         29.021 |
| Empty radio      | 18.118 |  16.197 | 10.353 |         26.819 |
| Slider thumb     |  6.294 |   4.381 | 25.014 |         20.144 |
| Slider track     |  2.200 |   2.583 | 41.400 |         40.842 |
| OK, primary      |  5.512 |   5.861 |  9.626 |         12.910 |
| Cancel           |  9.807 |  10.487 | 20.654 |         20.145 |
| Apply, disabled  |  7.300 |   7.967 |  8.291 |         12.577 |

The checkbox and radio samples cover the entire indicator and exclude the label. For example, Kit95 matched 165 of 169 pixels in the empty checkbox and 142 of 169 in the checked box. The browser draws the check with rotated borders.

The slider sits at 50 on a 137 px horizontal track. We measured the thumb and the first 20 px of the track separately. The track sample stops at the border. At column 10 of the sample, KitXP uses `#827f76` on the bottom row and KitVista uses `#8e989e`. Their references use `#ffffff` and `#fcfcfc`. Both kits draw a white shadow one row below the sample. Kit95 and Kit2000 each matched 78 of 80 track pixels.

Tabs and buttons include text. To separate the border and corners from most font differences, we also measured the outer three pixels on all four sides of each reference rectangle. Each corner counts once.

| Outer three pixels | Kit95 | Kit2000 |  KitXP | KitVista Basic |
| ------------------ | ----: | ------: | -----: | -------------: |
| Selected tab       | 1.067 |   0.785 | 12.241 |          0.000 |
| Inactive tab       | 1.254 |   0.923 | 13.103 |          4.518 |
| OK, primary        | 0.806 |   0.631 |  3.164 |         10.973 |
| Cancel             | 0.806 |   0.631 |  2.259 |          2.096 |
| Apply, disabled    | 0.806 |   0.631 |  0.217 |          3.238 |

For example, the KitVista selected tab matches the sampled border. Its full rectangle has an error of 26.694. The tab is wider and taller than the example. Font substitution, text rendering and the choice of pixels during resizing all affect the result.

## Dimensions

Each cell gives the reference size first and the kit size second, in pixels. The selected tab is the first tab. We used the third tab for the inactive sample because the selected tab can overlap its neighbor. Both crops include the first row of the panel. Every selected tab starts 2 px above the inactive tab.

| Sample              | Kit95         | Kit2000       | KitXP         | KitVista Basic |
| ------------------- | ------------- | ------------- | ------------- | -------------- |
| Selected tab        | 52×21 / 61×26 | 52×21 / 65×27 | 52×21 / 61×27 | 92×21 / 123×29 |
| Inactive tab        | 44×19 / 52×24 | 44×19 / 56×25 | 83×19 / 98×25 | 61×19 / 79×27  |
| Checkbox            | 13×13 / 13×13 | 13×13 / 13×13 | 13×13 / 13×13 | 13×13 / 14×14  |
| Radio               | 12×12 / 13×13 | 12×12 / 12×12 | 13×13 / 13×13 | 12×12 / 14×14  |
| Slider thumb        | 11×21 / 11×21 | 11×21 / 11×21 | 11×21 / 11×21 | 10×18 / 12×20  |
| Slider track height | 4 / 4         | 4 / 4         | 4 / 4         | 4 / 4          |
| OK, primary         | 75×23 / 75×26 | 75×23 / 77×26 | 73×21 / 75×24 | 73×21 / 75×26  |
| Cancel and Apply    | 75×23 / 75×26 | 75×23 / 75×24 | 73×21 / 75×24 | 73×21 / 75×26  |

The page sets each command button to 75 px wide. Kit2000 paints the primary button's black frame 1 px outside the button on each side. Its sample includes that frame. The script rounds the edges of each DOM rectangle to device pixels. The indicator and thumb dimensions describe the drawn parts. The clickable label or input can extend beyond them.

## Reference images

Save each PNG at its original size under the linked filename outside the checkout. The table gives the first 12 characters of each SHA-256 digest. The coordinates start at zero in the upper left. Each pair gives the left column and top row of one reference crop. Use the reference dimensions above and 20 px for the track width.

Marcin Wichary's GUIdebook supplies the Windows 95, 2000 Professional and XP Professional screenshots. For these Mouse Properties dialogs the selected tab reads "Buttons". The inactive tab reads "Motion" in the two classic releases and "Pointer Options" in XP.

| File                                                                                                  | SHA-256 prefix | Sample origins                                                                                                    |
| ----------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------- |
| [kit95.png](https://guidebookgallery.org/pics/gui/settings/mouse/win95-1-1.png)                       | `33212cd5ebc5` | Tabs 9,29 and 109,31. Radios 34,88 and 134,88. Thumb 135,287. Track 72,294. Buttons 158,415, 239,415 and 320,415. |
| [kit2000.png](https://guidebookgallery.org/pics/gui/settings/mouse/win2000pro-1-1.png)                | `670fa45579c2` | Same as Windows 95 except the thumb at 141,334 and track at 78,341.                                               |
| [mouse-win95.png](https://guidebookgallery.org/pics/gui/settings/mouse/win95-1-3.png)                 | `9e4294170d1e` | Empty checkbox 97,180.                                                                                            |
| [mouse-win2000pro.png](https://guidebookgallery.org/pics/gui/settings/mouse/win2000pro-1-3.png)       | `9f84f9b72f45` | Empty checkbox 88,287.                                                                                            |
| [timedate-win95.png](https://guidebookgallery.org/pics/gui/settings/timedate/win95-1-2.png)           | `f79403663116` | Checked checkbox 21,278.                                                                                          |
| [timedate-win2000pro.png](https://guidebookgallery.org/pics/gui/settings/timedate/win2000pro-1-2.png) | `6338ed4f2dc7` | Checked checkbox 21,278.                                                                                          |
| [kitxp.png](https://guidebookgallery.org/pics/gui/settings/mouse/winxppro-1-1.png)                    | `5ba87b784dca` | Tabs 9,36 and 109,38. Empty checkbox 33,91. Thumb 170,253. Track 116,261. Buttons 159,423, 240,423 and 321,423.   |
| [mouse3.png](https://guidebookgallery.org/pics/gui/settings/mouse/winxppro-1-3.png)                   | `3053fe1e51ce` | Checked checkbox 76,145.                                                                                          |
| [mouse4.png](https://guidebookgallery.org/pics/gui/settings/mouse/winxppro-1-4.png)                   | `c4674da7dfa2` | Radios 76,119 and 76,170.                                                                                         |

For KitVista Basic we used Microsoft's [layout](https://learn.microsoft.com/en-us/windows/win32/uxguide/vis-layout) and [slider](https://learn.microsoft.com/en-us/windows/win32/uxguide/ctrl-sliders) examples. The guides cover multiple Windows releases. System Properties shows a glass frame. We sampled only its client controls, including the "Computer Name" and "Advanced" tabs. These examples cannot establish an exact match to a particular Vista Basic installation.

| File                                                                                                              | SHA-256 prefix | Sample origins                                               |
| ----------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------ |
| [kitvista-control.png](https://learn.microsoft.com/en-us/windows/win32/uxguide/images/vis-layout-image39.png)     | `cfc622e8612c` | Tabs 28,49 and 176,51. Buttons 184,398, 265,398 and 346,398. |
| [vis-layout-image45.png](https://learn.microsoft.com/en-us/windows/win32/uxguide/images/vis-layout-image45.png)   | `07e1a629a82b` | Checkboxes 3,3 and 3,23.                                     |
| [vis-layout-image53.png](https://learn.microsoft.com/en-us/windows/win32/uxguide/images/vis-layout-image53.png)   | `ceb831cf6805` | Radios 2,2 and 2,21.                                         |
| [ctrl-sliders-image6.png](https://learn.microsoft.com/en-us/windows/win32/uxguide/images/ctrl-sliders-image6.png) | `0b18773ef7cd` | Thumb 169,15. Track 58,21.                                   |

## Repeat the measurements

Install the workspace dependencies and prepare the [packed examples](releases.md#check-all-four-kits). Use Chrome or set `CHROMIUM_PATH` to a Chromium executable. Run the command at the workspace root. Each archive needs only its own reference files.

```sh
node scripts/measure-control-fidelity.mjs ../kit-apps ../references \
  ../candidates/kit95-0.1.0.tgz ../candidates/kit2000-0.1.0.tgz \
  ../candidates/kitxp-0.1.0.tgz ../candidates/kitvista-0.1.0.tgz
```

Each JSON line records one archive, its browser version and the full SHA-256 digests of the archive and references. Each result includes the reference and rendered rectangles in left, top, width, height order. The `exact` count gives the number of matching RGB triplets after resizing. The `error` field covers the whole crop. Tabs and buttons also have a `rimError` field.

For a second build, append its archives to the same command. Check that the reference digests agree before comparing the results. The script checks image dimensions, crop bounds and control states. These measurements cover the listed idle states. They exclude hover, focus, dragging, touch and high contrast. Use the [device checks](device-checks.md) and [Windows checks](windows-checks.md) to review those cases.
