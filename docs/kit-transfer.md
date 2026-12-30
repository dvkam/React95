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

These tables report compressed response body bytes for the four [0.1.0 archives after the visual changes](https://github.com/dvkam/React95/pull/245). Node 26.13.0 and Vite 8.4.6 built the apps with the versions in the example lockfiles. Chromium 156.0.8078.79 ran the checks.

### Fresh page

Each column starts with an empty cache. The pair contains Kit95 and KitXP.

| Adapter | Encoding |  Kit95 |  KitXP | Kit2000 | KitVista |   Pair | All four |
| ------- | -------- | -----: | -----: | ------: | -------: | -----: | -------: |
| HTML    | gzip     |  6,069 |  6,657 |   6,530 |    6,711 |  8,820 |   12,247 |
| React   | gzip     | 72,313 | 72,899 |  72,775 |   72,955 | 74,643 |   77,642 |
| Vue     | gzip     | 29,282 | 29,867 |  29,738 |   29,922 | 30,999 |   33,941 |
| Solid   | gzip     | 13,224 | 13,812 |  13,687 |   13,861 | 14,895 |   17,935 |
| Svelte  | gzip     | 13,466 | 14,057 |  13,929 |   14,106 | 15,173 |   18,245 |
| Angular | gzip     | 95,035 | 95,625 |  95,497 |   95,676 | 96,835 |   99,905 |
| HTML    | Brotli   |  5,688 |  6,249 |   6,115 |    6,298 |  7,678 |   10,354 |
| React   | Brotli   | 67,622 | 68,181 |  68,049 |   68,230 | 69,593 |   72,257 |
| Vue     | Brotli   | 28,392 | 28,951 |  28,818 |   29,004 | 29,835 |   32,367 |
| Solid   | Brotli   | 12,793 | 13,353 |  13,219 |   13,398 | 14,109 |   16,644 |
| Svelte  | Brotli   | 13,012 | 13,574 |  13,438 |   13,622 | 14,376 |   16,934 |
| Angular | Brotli   | 88,840 | 89,401 |  89,269 |   89,448 | 90,346 |   92,963 |

### Visits in the same browser

The visitor opens Kit95, then the pair, then all four kits. Each step counts only new transfers. The total covers those three visits. Reopening the last page fetched only HTML in all twelve runs.

| Adapter | Encoding | Kit95 first | Add XP | Add 2000 and Vista |   Total | Repeat |
| ------- | -------- | ----------: | -----: | -----------------: | ------: | -----: |
| HTML    | gzip     |       6,069 |  6,698 |              9,341 |  22,108 |    319 |
| React   | gzip     |      72,331 |  5,985 |              8,272 |  86,588 |    316 |
| Vue     | gzip     |      29,334 |  5,643 |              7,843 |  42,820 |    315 |
| Solid   | gzip     |      13,162 |  6,760 |              9,316 |  29,238 |    316 |
| Svelte  | gzip     |      13,466 |  6,748 |              9,345 |  29,559 |    323 |
| Angular | gzip     |      95,084 |  6,847 |              9,225 | 111,156 |    313 |
| HTML    | Brotli   |       5,688 |  6,289 |              8,274 |  20,251 |    246 |
| React   | Brotli   |      67,619 |  5,560 |              7,504 |  80,683 |    246 |
| Vue     | Brotli   |      28,436 |  5,275 |              7,045 |  40,756 |    244 |
| Solid   | Brotli   |      12,719 |  6,363 |              8,294 |  27,376 |    244 |
| Svelte  | Brotli   |      13,014 |  6,342 |              8,280 |  27,636 |    253 |
| Angular | Brotli   |      88,895 |  6,448 |              8,273 | 103,616 |    241 |

Opening only the first route saved 4,607 to 6,178 bytes with gzip and 3,920 to 4,666 bytes with Brotli compared with opening all four kits together. Visiting all three routes transferred more bytes than opening all four together in every run.

With React and gzip, the first route transferred 72,331 bytes. Opening all four kits on a fresh page transferred 77,642 bytes. Visiting all three routes in sequence transferred 86,588 bytes, or 8,946 more than opening all four together.
