# Compare the store across frameworks

After the [library and HTML example installs](../../README.md#run-locally), run these commands from the repository root.

```sh
pnpm --dir examples/html/benchmark/frameworks install --frozen-lockfile
CHROMIUM_PATH=/usr/bin/chromium pnpm --dir examples/html/benchmark/frameworks run benchmark
```

Append `--brotli` for a second run with Brotli quality 6. The script saves screenshots and every sample in `examples/html/dist/benchmark/frameworks/`, with Brotli results in a separate `brotli/` directory.

## What's in each build

The [benchmark](../measure.mjs) builds all eight stores from one tarball. The four additional stores render in the browser. Each uses its own Kit95 Tabs adapter and keeps all three panels mounted.

| Client                                     | Implementation                                                                              |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| [Vue 3.5.48](./Store.vue)                  | `Tabs`, `Tab` and `TabBody` with `v-model`                                                  |
| [Svelte 5.63.0](./Store.svelte)            | `createSvelteTabs` with a reactive selection                                                |
| [Solid 2.0.6](./Store.jsx)                 | `createTabs` with stable panels for native form state                                       |
| [Angular 22.3.4](./angular.component.html) | `createAngularTabs` with signals, ahead-of-time template compilation and the Angular linker |

Vite bundles every client, including Angular. Results describe these fixtures and compiler settings. The Angular CLI may produce a different bundle.

Before compilation, [build.mjs](./build.mjs) fills each empty `<form></form>` with the order form from [index.html](../../index.html). The four clients use the same [native field handlers](../../order.js), CSS and fonts as HTML. React uses its standalone or root components for the form. This comparison covers the Tabs adapters and native form behavior. It makes no claims about NumberInput adapters or API traffic.

## Results

The HTML store transferred **25,433 B**. That is less than half the traffic of the Angular and both React clients. Against Vue, Svelte and Solid, the savings fall short of 50%.

Each row shows the [same five cold runs](../../README.md#what-the-benchmark-counts) over gzip level 6. Every run made five requests and sent 2,909 B. Each build transferred the same number of bytes at first load and after the full interaction. The last two columns compare switching from that row’s browser-rendered client to the shared HTML store.

| Client           |  Received |     Total |   Ready | HTML saves | Additional savings needed to halve traffic |
| ---------------- | --------: | --------: | ------: | ---------: | -----------------------------------------: |
| React root       |  91,571 B |  94,480 B | 78.3 ms |      73.1% |                                        0 B |
| React standalone |  91,578 B |  94,487 B | 70.4 ms |      73.1% |                                        0 B |
| Vue              |  46,636 B |  49,545 B | 75.1 ms |      48.7% |                                      661 B |
| Svelte           |  40,341 B |  43,250 B | 67.3 ms |      41.2% |                                    3,808 B |
| Solid            |  38,186 B |  41,095 B | 66.2 ms |      38.1% |                                    4,886 B |
| Angular          | 110,810 B | 113,719 B | 67.8 ms |      77.6% |                                        0 B |

These are comparisons between implementations of the same store. The four additional clients have no historical Kit95 store baseline. The [React server result](../../README.md#results) measures a separate deployment where Node renders the React components on every request.

### Brotli comparison

With Brotli quality 6, HTML transferred 24,801 B and React on the server transferred 24,826 B. The browser clients transferred 89,372 B for React root, 89,378 B for React standalone, 48,360 B for Vue, 42,291 B for Svelte, 40,185 B for Solid and 107,350 B for Angular. Switching to HTML again saved at least half the traffic of Angular and both React clients.

[Export an interactive static store](../progressive.md) to compare runtime costs, tab hydration in five frameworks and progressive enhancement across all six integrations.
