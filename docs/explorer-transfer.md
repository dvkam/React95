# Kit Explorer transfer budgets

A visit compares four print forms, opens DatePicker and returns to the form. Across six integrations, the browser and server exchanged **603,764 bytes** with gzip. That leaves 86,236 bytes under the limit, or 12.5%. Response bodies account for 548,813 bytes. The browser made 72 requests, down from 96.

## Where the savings came from

We ran the new Explorer with the [previous packages](https://github.com/dvkam/React95/pull/249) first. Transfer fell from 688,452 to 601,866 bytes. The new controls added 1,898 bytes. The net saving was 84,688 bytes.

The four sheets in a comparison differ in part because each kit prefixes selectors and custom properties with its name. The builder writes a common prefix into the comparison JSON so gzip can reuse longer sequences. Explorer joins the blocks before restoring the kit name because a prefix can span two blocks. The build check compares the resulting scripts and styles with the standalone files for all 816 examples. The package styles keep their original names.

With the current styles, the common prefix reduced gzip body bytes across the six Window and DatePicker comparisons by 63,575. All 204 comparison files compressed better. The shell also embeds its small SVG icon so the browser can draw the masthead and favicon without extra requests.

The first column covers the previous build. The next three split the current visit by page view. Each row starts with a new browser context. All numbers include HTTP headers and use gzip.

| Integration | Previous |  Window | DatePicker | Window again |   Total |  Saved |
| ----------- | -------: | ------: | ---------: | -----------: | ------: | -----: |
| HTML        |   79,637 |  45,514 |     19,993 |            0 |  65,507 | 14,130 |
| React       |  149,578 | 115,543 |     19,907 |            0 | 135,450 | 14,128 |
| Vue         |  107,550 |  73,183 |     20,270 |            0 |  93,453 | 14,097 |
| Solid       |   88,890 |  54,696 |     20,093 |            0 |  74,789 | 14,101 |
| Svelte      |   92,584 |  58,240 |     20,231 |            0 |  78,471 | 14,113 |
| Angular     |  170,213 | 135,927 |     20,167 |            0 | 156,094 | 14,119 |

Kit95 alone used 509,502 bytes, down from 532,302. That leaves 50,498 bytes under its separate limit, or 9.0%. Use the [NumberInput benchmark](kit-transfer.md) to compare imports on one page.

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
| Four kits   | 603,764 | 548,860 |                690,000 |
| Kit95 alone | 509,502 | 483,803 |                560,000 |

Use the [NumberInput benchmark](./kit-transfer.md) for a consumer app that loads several kits into one document. The Kit95 [workbench](../playground/README.md) has its own entry point and budgets.
