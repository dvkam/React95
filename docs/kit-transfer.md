# Measure the cost of adding a kit

The [NumberInput benchmark](../scripts/measure-kits.mjs) measures a page that uses one field per kit. Each field imports the kit's NumberInput adapter, its stylesheet and its original theme. Chromium checks the initial value of 2 and presses Increment. The field and form data must both report 4. The test also checks the computed field layout and theme.

Use the [packed consumer apps](../internal/contracts/README.md) outside the checkout. Run these commands at the workspace root with `CHROMIUM_PATH` set to the Chromium executable. Reuse the same archives for both runs.

```sh
node scripts/measure-kits.mjs ../kit95-apps ../kitxp.tgz ../kit2000.tgz ../kitvista.tgz --all-adapters > ../gzip.jsonl
node scripts/measure-kits.mjs ../kit95-apps ../kitxp.tgz ../kit2000.tgz ../kitvista.tgz --all-adapters --brotli > ../br.jsonl
```

Kit95 comes from the installed examples. The first additional archive determines the pair. Omit `--all-adapters` to run only plain HTML and React.

## Read the results

Each line reports one navigation. The standalone builds measure each kit alone, the pair together, and all supplied kits together. Each build starts with a fresh browser context and origin.

The shared build uses separate routes for Kit95, the pair and the full set. It loads those routes in order in the same context. An `add` row counts only the bytes requested on that navigation. Sum the rows to see what the visitor has transferred so far. The last visit repeats the final route. Each build caches scripts and styles for ten minutes and fetches HTML on every visit.

The `html`, `css` and `js` columns count compressed response bytes by file type. Their sum is `body`. The `wire` column counts the request and response bytes on the [HTTP/1.1 server](../examples/html/benchmark/http.mjs), including headers. It excludes transport overhead. Browser versions can change the headers. The server uses gzip level 6 or Brotli quality 6.

The JavaScript totals include the framework runtime. Vite uses Angular's linker at build time. The Angular app registers the field with `provideAppInitializer` and does not ship the compiler. Compare kit combinations within each adapter. These measurements cover one control. They do not estimate a full application or the fraction of visitors who open a second kit.

## Four packed kits

These tables report compressed response body bytes for the four 0.1.0 archives. Node 26.13.0 and Vite 8.4.6 built the apps with the versions in the example lockfiles. Chromium 156.0.8078.79 ran the checks.

### Fresh page

Each column starts with an empty cache. The pair contains Kit95 and KitXP.

| Adapter | Encoding |  Kit95 |  KitXP | Kit2000 | KitVista |   Pair | All four |
| ------- | -------- | -----: | -----: | ------: | -------: | -----: | -------: |
| HTML    | gzip     |  6,104 |  6,659 |   6,576 |    6,738 |  8,851 |   12,276 |
| HTML    | Brotli   |  5,724 |  6,256 |   6,170 |    6,335 |  7,684 |   10,373 |
| React   | gzip     | 72,351 | 72,904 |  72,815 |   72,983 | 74,670 |   77,671 |
| React   | Brotli   | 67,658 | 68,190 |  68,103 |   68,269 | 69,595 |   72,274 |
| Vue     | gzip     | 29,320 | 29,871 |  29,782 |   29,953 | 31,025 |   33,969 |
| Vue     | Brotli   | 28,425 | 28,959 |  28,872 |   29,044 | 29,839 |   32,384 |
| Solid   | gzip     | 13,260 | 13,814 |  13,725 |   13,895 | 14,922 |   17,963 |
| Solid   | Brotli   | 12,827 | 13,361 |  13,274 |   13,440 | 14,112 |   16,664 |
| Svelte  | gzip     | 13,505 | 14,061 |  13,973 |   14,138 | 15,202 |   18,272 |
| Svelte  | Brotli   | 13,048 | 13,581 |  13,496 |   13,660 | 14,382 |   16,951 |
| Angular | gzip     | 95,074 | 95,629 |  95,538 |   95,709 | 96,865 |   99,933 |
| Angular | Brotli   | 88,874 | 89,408 |  89,323 |   89,489 | 90,352 |   92,981 |

### Visits in the same browser

The visitor opens Kit95, then the pair, then all four kits. Each step counts only new transfers. The total covers those three visits. Reopening the last page fetched only HTML in all twelve runs.

| Adapter | Encoding | Kit95 first | Add XP | Add 2000 and Vista |   Total | Repeat |
| ------- | -------- | ----------: | -----: | -----------------: | ------: | -----: |
| HTML    | gzip     |       6,104 |  6,696 |              9,380 |  22,180 |    317 |
| HTML    | Brotli   |       5,724 |  6,294 |              8,313 |  20,331 |    243 |
| React   | gzip     |      72,369 |  5,983 |              8,315 |  86,667 |    317 |
| React   | Brotli   |      67,654 |  5,564 |              7,541 |  80,759 |    243 |
| Vue     | gzip     |      29,371 |  5,647 |              7,892 |  42,910 |    319 |
| Vue     | Brotli   |      28,470 |  5,280 |              7,090 |  40,840 |    245 |
| Solid   | gzip     |      13,199 |  6,759 |              9,362 |  29,320 |    318 |
| Solid   | Brotli   |      12,753 |  6,368 |              8,337 |  27,458 |    244 |
| Svelte  | gzip     |      13,503 |  6,754 |              9,396 |  29,653 |    328 |
| Svelte  | Brotli   |      13,049 |  6,350 |              8,326 |  27,725 |    255 |
| Angular | gzip     |      95,123 |  6,852 |              9,271 | 111,246 |    317 |
| Angular | Brotli   |      88,933 |  6,455 |              8,315 | 103,703 |    242 |

Opening only the first route saved 4,598 to 6,172 bytes with gzip and 3,902 to 4,649 bytes with Brotli compared with opening all four kits together. Visiting all three routes transferred more bytes than opening all four together in every run.

With React and gzip, the first route transferred 72,369 bytes. Opening all four kits on a fresh page transferred 77,671 bytes. Visiting all three routes in sequence transferred 86,667 bytes, or 8,996 more than opening all four together.
