# Kit Explorer transfer budgets

A visit compares four print forms, opens DatePicker and returns to the form. Across six integrations, the browser and server exchanged **673,842 bytes** with gzip. That leaves 16,158 bytes under the limit. The request count stayed at 96. Response bodies account for 599,907 bytes.

## Cost of the updated site

The new captions, Guide and search announcements added 2,986 bytes across six visits since the [first visual pass](https://github.com/dvkam/React95/pull/245), which used 670,856 bytes.

Each row starts with a new browser context. The first column of numbers covers the whole visit at [the component freeze](https://github.com/dvkam/React95/pull/244). The next three split the current visit by page view. All numbers include HTTP headers and use gzip.

| Integration |  Frozen |  Window | DatePicker | Window again |   Total | Increase |
| ----------- | ------: | ------: | ---------: | -----------: | ------: | -------: |
| HTML        |  75,074 |  50,612 |     25,523 |        1,058 |  77,193 |    2,119 |
| React       | 145,017 | 120,646 |     25,423 |        1,058 | 147,127 |    2,110 |
| Vue         | 103,033 |  78,262 |     25,822 |        1,058 | 105,142 |    2,109 |
| Solid       |  84,338 |  59,789 |     25,608 |        1,058 |  86,455 |    2,117 |
| Svelte      |  88,030 |  63,338 |     25,755 |        1,058 |  90,151 |    2,121 |
| Angular     | 165,659 | 141,029 |     25,687 |        1,058 | 167,774 |    2,115 |

For Kit95 alone, the same six visits used 531,162 bytes. The first visual pass used 528,900 bytes. Use the [NumberInput benchmark](kit-transfer.md) to compare imports on one page.

## Earlier comparison with a control build

The baseline includes all three page views in the control build. The next three columns split the optimized visit by page view.

| Integration         | Baseline |  Window | DatePicker | Window again | Optimized total | Control requests | Optimized requests |
| ------------------- | -------: | ------: | ---------: | -----------: | --------------: | ---------------: | -----------------: |
| HTML and JavaScript |  107,395 |  49,322 |     24,694 |        1,058 |          75,074 |               16 |                 15 |
| React               |  269,420 | 119,361 |     24,598 |        1,058 |         145,017 |               94 |                 17 |
| Vue                 |  258,245 |  76,987 |     24,988 |        1,058 |         103,033 |              106 |                 16 |
| Solid               |  229,515 |  58,494 |     24,786 |        1,058 |          84,338 |              102 |                 16 |
| Svelte              |  233,696 |  62,042 |     24,930 |        1,058 |          88,030 |              102 |                 16 |
| Angular             |  312,119 | 139,732 |     24,869 |        1,058 |         165,659 |              102 |                 16 |

The earlier experiment compared two builds with the same styles. The control used 1,410,390 bytes. The optimized build used 661,151 bytes, a saving of 53.1%. This comparison covers the four-kit visit in Explorer. It cannot predict savings for an entire application.

The control build grouped four HTML examples. For framework examples it loaded four individual pages with Vite's shared chunks. Both builds used the same packed examples, artwork and styles. The optimized build keeps each framework runtime separate and bundles the remaining modules by family. When you select all four kits, one response contains the four examples. The page holds the latest two comparisons in memory. A single-kit link still requests its own files.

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
| Four kits   | 673,842 | 626,064 |                690,000 |
| Kit95 alone | 531,162 | 504,815 |                560,000 |

Use the [NumberInput benchmark](./kit-transfer.md) for a consumer app that loads several kits into one document. The Kit95 [workbench](../playground/README.md) has its own entry point and budgets.
