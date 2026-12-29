# Kit Explorer transfer budgets

A visit compares four print forms, opens DatePicker and returns to the form. Across six integrations, the browser and server exchanged **661,151 bytes** with gzip. A control build used 1,410,390 bytes for the same visits. The 53.1% saving applies to this comparison in [Kit Explorer](../apps/explorer/). A visit with only Kit95 saved 12.0%.

## HTTP bytes with gzip

Each row starts with a new browser context. The baseline includes all three page views in the control build. The next three columns split the current visit by page view.

| Integration         | Baseline |  Window | DatePicker | Window again | Current total | Requests before | Requests now |
| ------------------- | -------: | ------: | ---------: | -----------: | ------------: | --------------: | -----------: |
| HTML and JavaScript |  107,395 |  49,322 |     24,694 |        1,058 |        75,074 |              16 |           15 |
| React               |  269,420 | 119,361 |     24,598 |        1,058 |       145,017 |              94 |           17 |
| Vue                 |  258,245 |  76,987 |     24,988 |        1,058 |       103,033 |             106 |           16 |
| Solid               |  229,515 |  58,494 |     24,786 |        1,058 |        84,338 |             102 |           16 |
| Svelte              |  233,696 |  62,042 |     24,930 |        1,058 |        88,030 |             102 |           16 |
| Angular             |  312,119 | 139,732 |     24,869 |        1,058 |       165,659 |             102 |           16 |

The control build grouped four HTML examples. For framework examples it loaded four individual pages with Vite's shared chunks. Both builds used the same packed examples, artwork and styles. The current build keeps each framework runtime separate and bundles the remaining modules by family. When you select all four kits, one response contains the four examples. The page holds the latest two comparisons in memory. A single-kit link still requests its own files.

The compressed response bodies alone fell 40.9%, from 994,332 to 587,216 bytes. The browser made 96 requests instead of 522. Fewer HTTP headers account for the rest of the saving. A dedicated Kit95 visit used 526,842 bytes across six integrations, down from 598,386. On some single-kit routes DatePicker costs more because each family includes its own small helpers.

## Reproduce the current results

Follow the [build instructions](../apps/explorer/README.md#build-the-site). With the same example directory, run the two commands below.

```sh
pnpm run check:explorer ../kit-apps --measure
pnpm run check:explorer ../kit-apps --measure --brotli
```

The local HTTP/1.1 server serves the site under `/kits/`. It uses compression level 6 and caches JavaScript and CSS for ten minutes. The test counts request and response bytes on the server sockets, including headers. It excludes TCP, TLS and DNS. Chromium 156 ran at 1366 by 900. Each command measures 36 page views and checks the requested paths. Other browsers and hosting policies change the totals.

| Six visits  |    Gzip |  Brotli | Chromium limit per run |
| ----------- | ------: | ------: | ---------------------: |
| Four kits   | 661,151 | 614,632 |                690,000 |
| Kit95 alone | 526,842 | 500,471 |                560,000 |

Use the [NumberInput benchmark](./kit-transfer.md) for a consumer app that loads several kits into one document. The Kit95 [workbench](../playground/README.md) has its own entry point and budgets.
