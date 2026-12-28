# Export the store as an interactive static page

Keep the framework for authoring. For this fixed store, the browser only needs tab selection, native fields and two step buttons. Run the [framework benchmark setup](frameworks/README.md) first. The optional exporter uses FontTools 4.61.1 and Brotli 1.2.0 or newer. Install them in a Python virtual environment with `python -m pip install fonttools==4.61.1 brotli`. Make sure `pyftsubset` is on your path.

```sh
export CHROMIUM_PATH=/usr/bin/chromium
node examples/html/benchmark/measure.mjs --progressive
node examples/html/benchmark/measure.mjs --progressive --brotli
```

Serve one folder under `examples/html/dist/benchmark/progressive/sites/` at the web root. The React folder is called `root`. Each folder contains HTML with inline styles and one script. The page accepts edits before that script arrives. It activates the tab strip and step buttons once their handlers are ready.

## What changes

The exporter runs each production app in Chromium at build time and captures its initial markup. It preserves all three panels and the initial form values. Each page uses Kit95's tab keyboard handler. The fixed tab list needs no code for adding, removing or disabling tabs. The form stays mounted throughout the workflow. No framework starts in the visitor's browser.

The export includes only the characters in the page plus the number field alphabet. It embeds both font weights in the stylesheet and removes hinting. Rebuild when labels change. Use full fonts for user content, localization or other dynamic text. The benchmark checks pixels in Chromium on Linux. Other font renderers can differ. The page needs a content security policy that permits its inline style and data fonts.

Use this exporter only with trusted build inputs. It captures the current page, including any data rendered into it. Keep the framework client when the app needs live state outside the handlers in [fixed-tabs.js](fixed-tabs.js) and [order.js](../order.js).

## Results

Five fresh Chromium 156 contexts per build ran the same order workflow. Gzip and Brotli use level 6. The totals include HTTP/1.1 request and response headers through the last interaction. Each static page uses two requests. Each original uses five. The benchmark compares five screenshots per run, checks edits with JavaScript delayed and fails if a static page exceeds half its own baseline.

| Integration | Minimal client JS gzip | Original gzip | Static gzip | Saved | Original Brotli | Static Brotli |
| ----------- | ---------------------: | ------------: | ----------: | ----: | --------------: | ------------: |
| HTML        |                      0 |        25,544 |      10,833 | 57.6% |          24,907 |         9,997 |
| React       |                 67,580 |        94,766 |      10,924 | 88.5% |          89,642 |        10,085 |
| Vue         |                 24,162 |        49,657 |      10,804 | 78.2% |          48,468 |         9,970 |
| Angular     |                 88,257 |       113,827 |      10,808 | 90.5% |         107,457 |         9,969 |
| Solid       |                 10,416 |        41,206 |      10,804 | 73.8% |          40,292 |         9,974 |
| Svelte      |                 10,305 |        43,361 |      10,820 | 75.0% |          42,397 |         9,987 |

The minimal client renders a paragraph with each framework. That column counts compressed JavaScript alone. Compression and shared code make direct subtraction unreliable.

The React server also rendered the complete order page with only its tab strip hydrated. That variant transferred 91,586 gzip bytes, a saving of 3.4%. The existing React server page with native interactions and full fonts used 25,583 bytes. This isolates the cost of retaining React on this route. The static savings include changes to fonts, styles and request count. They apply to the store fixture. The benchmark makes no API calls and excludes build and server CPU.

The two subsets derived from [MS Sans Serif](https://fontstruct.com/fontstructions/show/1384746) and [MS Sans Serif Bold](https://fontstruct.com/fontstructions/show/1384862) by lou retain the [CC BY-SA 3.0 license](https://creativecommons.org/licenses/by-sa/3.0/).
