# HTML store

The store sends the order form in [index.html](./index.html). You can type an amount and change Fast shipping before JavaScript loads. [main.js](./main.js) connects the tabs through `kit95/tabs/core`. [order.js](./order.js) connects the spinner buttons through the number field's native `stepUp()` and `stepDown()` methods. Changing tabs hides the form and keeps its values.

## Run locally

From the repository root with Node 26 and the pinned pnpm version, run

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm --dir examples/html install --frozen-lockfile
pnpm --dir examples/html run dev
```

For a production build, run `pnpm --dir examples/html run build`. Vite writes the static site to `examples/html/dist/`.

## Print a ticket without JavaScript

After the steps above, run `node examples/html/ticket.mjs > ticket.html`. Open the file in a browser. Choose the paper size, number of copies and ink color, then print the page. Reset restores the defaults.

[ticket.mjs](./ticket.mjs) renders eleven Kit95 controls at build time. Vite bundles [ticket.css](./ticket.css) into the same file. Links jump to sections, and the browser handles edits and reset. The page makes no requests for styles, fonts or scripts. Edits last until you reset or close the page. Print a copy to keep them.

## Measure the packed store

After the installs and library build above, run the following command from the repository root. Set `CHROMIUM_PATH` to your local Chromium or Chrome executable.

```sh
CHROMIUM_PATH=/usr/bin/chromium pnpm --dir examples/html run benchmark
```

The benchmark packs the current library build once. Vite builds four stores in separate temporary directories using that archive. The three React stores share [one component](./benchmark/store.jsx).

- The two browser builds use `createRoot`. The [root entry](./benchmark/root.jsx) imports the controls from `kit95`. The [standalone entry](./benchmark/standalone.jsx) imports them from individual subpaths. Both use a React fragment and the same [control stylesheets](./controls.css).
- The [React server](./benchmark/server.jsx) calls `renderToStaticMarkup` with the standalone components for every page request. The browser runs [main.js](./main.js) without React or hydration.
- The HTML store sends [handwritten markup](./index.html). The benchmark checks that the HTML and React server scripts match byte for byte. It also checks that every store loads the same CSS and two Kit95 fonts.

The script writes all runs to `examples/html/dist/benchmark/report.json` and saves the screenshots alongside it. Each run must fetch every emitted browser asset once. The script compares each PNG against the first React root run. Both the HTML and React server stores must transfer at most half the measured React root total. For gzip they also have to stay within 52,645 bytes, half the historical 105,291-byte budget rounded down.

The [optional framework comparison](./benchmark/frameworks/README.md) runs the same checks against four additional stores built with Vue, Svelte, Solid and Angular.

## Results

**The React root build transferred 13,785 fewer bytes** with static control styles. Traffic fell from 108,265 B at [`25a1f2d`](https://github.com/dvkam/React95/commit/25a1f2d) to 94,480 B, a 12.7% reduction. The browser builds now differ by just 7 B. Neither reached the 50% target. Rendering React on the server and sending only the interaction code saved 73.0% against the current React root. This store makes no API calls.

| Store            | Requests |    Sent | Received | Initial total | Total after interaction | Savings vs root |   Ready |
| ---------------- | -------: | ------: | -------: | ------------: | ----------------------: | --------------: | ------: |
| React root       |        5 | 2,909 B | 91,571 B |      94,480 B |                94,480 B |              0% | 78.3 ms |
| React standalone |        5 | 2,909 B | 91,578 B |      94,487 B |                94,487 B |            0.0% | 70.4 ms |
| React server     |        5 | 2,909 B | 22,565 B |      25,474 B |                25,474 B |           73.0% | 47.6 ms |
| HTML             |        5 | 2,909 B | 22,524 B |      25,433 B |                25,433 B |           73.1% | 48.4 ms |

The root script shrank from 90,281 B to 73,807 B compressed. Its stylesheet grew from 986 B to 3,676 B and now matches the other stores. The standalone, React server and HTML totals stayed the same. All five screenshots for each store matched the earlier run.

The server-rendered page adds 670 compressed bytes of HTML compared with the standalone browser build. Its script shrinks from 73,810 to 4,128 bytes. The browser handles the checkbox directly, so [controls.css](./controls.css) hides React’s initial checkmark as soon as the user unchecks the box.

These are medians of five cold runs per store on Linux with Chromium 156.0.8078.79, Node 26.13.0, Vite 8.4.6 and React 19.3.1. Byte totals matched across all five runs. The first frame after the app attaches its handlers marks readiness. Timing varies with machine load.

The fixture follows the [Tabs store story](../../internal/renderers/src/Tabs/Tabs.stories.tsx). All four versions keep the panels mounted. The earlier [React benchmark](https://github.com/dvkam/React95/pull/56) used a different fixture with four requests. This one fetches a separate stylesheet in every build.

### Brotli comparison

Append `--brotli` to the benchmark command to repeat the run with Brotli quality 6. The script writes a separate report under `dist/benchmark/brotli/`. With the same five requests per store, median totals were 89,372 B for React root, 89,378 B for React standalone, 24,826 B for React server and 24,801 B for HTML. Both HTML-first builds saved 72.2% against the Brotli root build.

## What the benchmark counts

Each run opens a fresh browser context with service workers blocked. A local HTTP/1.1 server sends every asset with `Cache-Control: no-store` and gzip level 6 by default. The script adds bytes read and written across all server sockets. That includes request lines, status lines, headers and compressed bodies. It excludes transport overhead.

1. The browser loads the store at 1280 by 720 pixels. After the fonts load and the network has been idle for 500 ms, the script records the initial bytes.
2. The browser unchecks Fast shipping, tests the minimum amount, enters 3 and uses both spinner buttons. It clicks Accessories, Clothing and Shoes, then uses Left and Home. The script checks focus, panel contents and form data. It also checks that the original form stays mounted.
3. The browser resizes to 320 pixels. The script checks for horizontal overflow and compares the narrow screenshot and four desktop states. It uses Up and Down on the number field, presses Enter, then toggles the checkbox with Space. It counts traffic through another 500 ms and page close.

For the HTML and React server stores, a separate check holds back JavaScript, edits both fields, then releases the script and increments the amount. It verifies that the early edits survive.
