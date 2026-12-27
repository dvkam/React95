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

## Measure the packed store

After the installs and library build above, run the following command from the repository root. Set `CHROMIUM_PATH` to your local Chromium or Chrome executable.

```sh
CHROMIUM_PATH=/usr/bin/chromium pnpm --dir examples/html run benchmark
```

The benchmark packs the current library build once. Vite builds four stores in separate temporary directories using that archive. The three React stores share [one component](./benchmark/store.jsx).

- The two browser builds use `createRoot`. The [root entry](./benchmark/root.jsx) includes `ThemeProvider`. The [standalone entry](./benchmark/standalone.jsx) imports individual components and CSS.
- The [React server](./benchmark/server.jsx) calls `renderToStaticMarkup` with the standalone components for every page request. The browser runs [main.js](./main.js) without React or hydration.
- The HTML store sends [handwritten markup](./index.html). The benchmark checks that its script and styles match the React server assets byte for byte. All four stores load the same two Kit95 fonts.

The script writes all runs to `examples/html/dist/benchmark/report.json` and saves the screenshots alongside it. Each run must fetch every emitted browser asset once. The script compares each PNG against the first React root run. Both the HTML and React server stores must transfer at most half the measured React root total. For gzip they also have to stay within 52,645 bytes, half the historical 105,291-byte budget rounded down.

The [optional framework comparison](./benchmark/frameworks/README.md) runs the same checks against four additional stores built with Vue, Svelte, Solid and Angular.

## Results

**Rendering React on the server saved 81,439 bytes** over the React root build. Moving the browser build to standalone imports saved 13,761 bytes. Neither browser-rendered React store reached the 50% target. The store makes no API calls, so these results measure page traffic alone.

| Store            | Requests |    Sent |  Received | Initial total | Total after interaction | Savings vs root |    Ready |
| ---------------- | -------: | ------: | --------: | ------------: | ----------------------: | --------------: | -------: |
| React root       |        5 | 2,909 B | 103,974 B |     106,883 B |               106,883 B |              0% | 118.6 ms |
| React standalone |        5 | 2,909 B |  90,213 B |      93,122 B |                93,122 B |           12.9% |  94.4 ms |
| React server     |        5 | 2,909 B |  22,535 B |      25,444 B |                25,444 B |           76.2% |  94.7 ms |
| HTML             |        5 | 2,909 B |  22,513 B |      25,422 B |                25,422 B |           76.2% |  67.0 ms |

The server-rendered page adds 651 compressed bytes of HTML compared with the standalone browser build. Its script shrinks from 72,456 to 4,128 bytes. The browser handles the checkbox directly, so [controls.css](./controls.css) hides React’s initial checkmark as soon as the user unchecks the box.

These are medians of five cold runs per store on Linux with Chromium 156.0.8078.79, Node 26.13.0, Vite 8.4.6 and React 19.3.1. Byte totals matched across all five runs. The first frame after the app attaches its handlers marks readiness. Timing varies with machine load.

This comparison uses Kit95 at `a14a075` and a new fixture based on the [Tabs store story](../../src/Tabs/Tabs.stories.tsx). All four versions keep the panels mounted. The earlier [React benchmark](https://github.com/dvkam/React95/pull/56) used a different fixture with four requests. This one fetches a separate stylesheet in every build.

### Brotli comparison

Append `--brotli` to the benchmark command to repeat the run with Brotli quality 6. The script writes a separate report under `dist/benchmark/brotli/`. With the same five requests per store, median totals were 101,110 B for React root, 88,056 B for React standalone, 24,796 B for React server and 24,784 B for HTML. Both HTML-first builds saved 75.5% against the Brotli root build.

## What the benchmark counts

Each run opens a fresh browser context with service workers blocked. A local HTTP/1.1 server sends every asset with `Cache-Control: no-store` and gzip level 6 by default. The script adds bytes read and written across all server sockets. That includes request lines, status lines, headers and compressed bodies. It excludes transport overhead.

1. The browser loads the store at 1280 by 720 pixels. After the fonts load and the network has been idle for 500 ms, the script records the initial bytes.
2. The browser unchecks Fast shipping, tests the minimum amount, enters 3 and uses both spinner buttons. It clicks Accessories, Clothing and Shoes, then uses Left and Home. The script checks focus, panel contents and form data. It also checks that the original form stays mounted.
3. The browser resizes to 320 pixels. The script checks for horizontal overflow and compares the narrow screenshot and four desktop states. It uses Up and Down on the number field, presses Enter, then toggles the checkbox with Space. It counts traffic through another 500 ms and page close.

For the HTML and React server stores, a separate check holds back JavaScript, edits both fields, then releases the script and increments the amount. It verifies that the early edits survive.
