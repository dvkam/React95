# HTML store

The store sends the order form in [index.html](./index.html). You can type an amount and change Fast shipping before JavaScript loads. [main.js](./main.js) connects the tabs through `kit95/tabs/core` and the spinner buttons through the number field's native `stepUp()` and `stepDown()` methods. Changing tabs hides the form and keeps its values.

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

The benchmark packs the current library build once. Vite builds three stores in separate temporary directories using that archive. The two React builds share [one component](./benchmark/store.jsx). The [root entry](./benchmark/root.jsx) uses `ThemeProvider`. The [standalone entry](./benchmark/standalone.jsx) and HTML store use identical CSS. All three load the same two Kit95 fonts.

The script writes all runs to `examples/html/dist/benchmark/report.json` and saves the screenshots alongside it. Each run must fetch every emitted asset once. The script compares each PNG against the first React root run. It fails if HTML exceeds half the measured React root total or 52,645 bytes, half the historical 105,291-byte budget rounded down.

## Results

The HTML store transferred **81,496 fewer bytes** than the React root store. Standalone React saved 13,788 bytes. Only HTML reached the 50% target. The store makes no API calls, so these results measure page traffic alone.

| Store            | Requests |    Sent |  Received | Initial total | Total after interaction | Savings vs root |    Ready |
| ---------------- | -------: | ------: | --------: | ------------: | ----------------------: | --------------: | -------: |
| React root       |        5 | 2,909 B | 103,989 B |     106,898 B |               106,898 B |              0% | 122.0 ms |
| React standalone |        5 | 2,909 B |  90,201 B |      93,110 B |                93,110 B |           12.9% | 109.2 ms |
| HTML             |        5 | 2,909 B |  22,493 B |      25,402 B |                25,402 B |           76.2% |  60.2 ms |

These are medians of five cold runs per store on Linux with Chromium 156.0.8078.79, Node 26.13.0, Vite 8.4.6 and React 19.3.1. Byte totals matched across all five runs. The first frame after the app attaches its handlers marks readiness. Timing varies with machine load.

This comparison uses Kit95 at `a14a075` and a new fixture based on the [Tabs store story](../../src/Tabs/Tabs.stories.tsx). All three versions keep the panels mounted. The earlier [React benchmark](https://github.com/dvkam/React95/pull/56) used a different fixture with four requests. This one fetches a separate stylesheet in every build.

## What the benchmark counts

Each run opens a fresh browser context with service workers blocked. A local HTTP/1.1 server sends every asset with `Cache-Control: no-store` and gzip level 6. The script adds bytes read and written across all server sockets. That includes request lines, status lines, headers and compressed bodies. It excludes transport overhead.

1. The browser loads the store at 1280 by 720 pixels. After the fonts load and the network has been idle for 500 ms, the script records the initial bytes.
2. The browser unchecks Fast shipping, tests the minimum amount, enters 3 and uses both spinner buttons. It clicks Accessories, Clothing and Shoes, then uses Left and Home. The script checks focus, panel contents and form data.
3. The browser resizes to 320 pixels. The script checks for horizontal overflow and compares the narrow screenshot and four desktop states. It counts traffic through another 500 ms and page close.

A separate check holds back the JavaScript, edits both fields, then releases the script and increments the amount. It verifies that the early edits survive.
