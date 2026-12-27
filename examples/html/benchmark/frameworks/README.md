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

The HTML store transferred **25,422 B**. That is less than half the traffic of the Angular and both React clients. Against Vue, Svelte and Solid, the savings fall short of 50%.

Each row shows the [same five cold runs](../../README.md#what-the-benchmark-counts) over gzip level 6. Every run made five requests and sent 2,909 B. Each build transferred the same number of bytes at first load and after the full interaction. The last two columns compare switching from that row’s browser-rendered client to the shared HTML store.

| Client           |  Received |     Total |    Ready | HTML saves | Additional savings needed to halve traffic |
| ---------------- | --------: | --------: | -------: | ---------: | -----------------------------------------: |
| React root       | 103,974 B | 106,883 B | 118.6 ms |      76.2% |                                        0 B |
| React standalone |  90,213 B |  93,122 B |  94.4 ms |      72.7% |                                        0 B |
| Vue              |  46,625 B |  49,534 B |  87.3 ms |      48.7% |                                      655 B |
| Svelte           |  40,327 B |  43,236 B |  94.5 ms |      41.2% |                                    3,804 B |
| Solid            |  38,174 B |  41,083 B |  86.3 ms |      38.1% |                                    4,881 B |
| Angular          | 110,798 B | 113,707 B |  93.8 ms |      77.6% |                                        0 B |

These are comparisons between implementations of the same store. The four additional clients have no historical Kit95 store baseline. The [React server result](../../README.md#results) measures a separate deployment where Node renders the React components on every request.

### Brotli comparison

With Brotli quality 6, HTML transferred 24,784 B and React on the server transferred 24,796 B. Total bytes sent and received for the browser clients were 101,110 B for React root, 88,056 B for React standalone, 48,347 B for Vue, 42,276 B for Svelte, 40,171 B for Solid and 107,336 B for Angular. The same three clients cleared the 50% target when switching to HTML.
