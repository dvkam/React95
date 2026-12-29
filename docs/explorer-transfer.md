# Kit Explorer transfer budgets

A visit compares four print forms, opens DatePicker and returns to the form. Across six integrations, the browser and server exchanged **652,780 bytes** with gzip. A control build used 1,392,511 bytes for the same visits. The 53.1% saving applies to this comparison in [Kit Explorer](../apps/explorer/). A visit with only Kit95 saved 11.9%.

## HTTP bytes with gzip

Each row starts with a new browser context. The baseline includes all three page views in the control build. The next three columns split the current visit by page view.

| Integration         | Baseline |  Window | DatePicker | Window again | Current total | Requests before | Requests now |
| ------------------- | -------: | ------: | ---------: | -----------: | ------------: | --------------: | -----------: |
| HTML and JavaScript |  105,705 |  48,002 |     24,638 |        1,048 |        73,688 |              15 |           14 |
| React               |  266,253 | 118,020 |     24,543 |        1,048 |       143,611 |              93 |           16 |
| Vue                 |  254,956 |  75,664 |     24,934 |        1,048 |       101,646 |             105 |           15 |
| Solid               |  226,270 |  57,163 |     24,728 |        1,048 |        82,939 |             101 |           15 |
| Svelte              |  230,454 |  60,712 |     24,875 |        1,048 |        86,635 |             101 |           15 |
| Angular             |  308,873 | 138,402 |     24,811 |        1,048 |       164,261 |             101 |           15 |

The control build grouped four HTML examples. For framework examples it loaded four individual pages with Vite's shared chunks. Both builds used the same packed examples, artwork and styles. The current build keeps each framework runtime separate and bundles the remaining modules by family. When you select all four kits, one response contains the four examples. The page holds the latest two comparisons in memory. A single-kit link still requests its own files.

The compressed response bodies alone fell 40.8%, from 986,159 to 584,293 bytes. The browser made 90 requests instead of 516. Fewer HTTP headers account for the rest of the saving. A dedicated Kit95 visit used 517,731 bytes across six integrations, down from 587,937. On some single-kit routes DatePicker costs more because each family includes its own small helpers.

## Reproduce the current results

Follow the [build instructions](../apps/explorer/README.md#build-the-site). With the same example directory, run the two commands below.

```sh
pnpm run check:explorer ../kit-apps --measure
pnpm run check:explorer ../kit-apps --measure --brotli
```

The local HTTP/1.1 server uses compression level 6 and caches JavaScript and CSS for ten minutes. The test counts request and response bytes on the server sockets, including headers. It excludes TCP, TLS and DNS. Chromium 156 ran at 1366 by 900. Each command measures 36 page views and checks the requested paths. Other browsers and hosting policies change the totals.

| Six visits  |    Gzip |  Brotli | Chromium limit per run |
| ----------- | ------: | ------: | ---------------------: |
| Four kits   | 652,780 | 606,899 |                690,000 |
| Kit95 alone | 517,731 | 491,826 |                560,000 |

Use the [NumberInput benchmark](./kit-transfer.md) for a consumer app that loads several kits into one document. The Kit95 [workbench](../playground/README.md) has its own entry point and budgets.
