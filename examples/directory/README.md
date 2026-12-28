# Search a remote directory

Choose a reviewer by name, team and email. Two people share the name Sam Lee. The [directory client](lookup.ts) updates the search text immediately and waits 100 ms before sending a query. It cancels work that can no longer answer the query and offers Retry if the request fails.

The application owns the requests. TokenField displays the current options, handles keyboard selection and reports edits. Each adapter connects the same [field state](field.ts) to its own host.

| Integration | Entry                                               |
| ----------- | --------------------------------------------------- |
| HTML        | [Mount and update the field](html.ts)               |
| React       | [Use state and clean up on unmount](react.ts)       |
| Vue         | [Keep the current options in a shallow ref](vue.ts) |
| Angular     | [Connect a signal to the host](angular.ts)          |
| Solid       | [Create a field inside a reactive root](solid.ts)   |
| Svelte      | [Attach to a div](Invite.svelte)                    |

## When a result is safe to reuse

The [local server](people.mjs) returns the first five matches in directory order. A page includes `complete: true` only if it contains every match. A repeated query can reuse any fresh page. A longer query can narrow a complete page because the client and server use the same [substring match](matches.ts) and order. The first page for "s" omits Sofia Webb, so typing "sofia" still needs a request.

If you type "sa" and then "sam" while the first request is in flight, its response can still help. A complete "sa" page that arrives during the next 100 ms pause supplies the matches for "sam". An incomplete page or an error leaves the "sam" request scheduled. Once that request starts, the client cancels the old one. Clearing the field, deleting letters or switching to a different name cancels the old request immediately.

Use this approach only with a server that makes those guarantees. Search ranking, permissions or fuzzy matching can change the answer. Keep results private to one field and user. This example keeps up to eight pages for 30 seconds in memory. Destroy the field and its directory when switching accounts. Check access again before inviting someone.

## Repeat the measurement

Run these commands from the repository root with Node 26 and Chromium. Use a new directory for the installed examples.

```sh
pnpm run build
pnpm run verify:package --examples ../kit95-apps
node scripts/measure-directory.mjs ../kit95-apps --check --output=directory.json
```

Append an app name such as `vue` to run a single integration. Set `CHROMIUM_PATH` to use a local executable. The script builds three versions of each page. The first sends every nonempty input. The second waits for a pause. The third waits for a pause and reuses results. All call the same loopback HTTP endpoint with synthetic contacts. No invitation leaves the page.

Chromium types "Sam", adds " Lee", selects Legal, searches for "Ada" then " Perez", and selects Design. It removes the first Sam and searches for "Sam" again to add the designer. The test checks the names, email addresses, teams and order at each pause. It requests 45 ms and 155 ms between keystrokes. A busy runner can introduce extra pauses.

The JSON reports cold page bytes, API bytes and their sum. Each total counts both directions on HTTP/1.1 sockets, including headers. It excludes TLS and packet overhead. Timings start at the last input event in each group and end at the first animation frame callback that sees suggestions and a cleared busy flag. A cache miss pays the 100 ms delay. A cache hit skips it.

## Results

Chromium 156 used the packed build at `20deebe` on Linux. Each integration sent the same requests with reuse enabled. Gzip and Brotli used level 6.

| Typing interval | Compression | Every input |       Pause only | Pause and reuse |    Sent | Received |
| --------------- | ----------- | ----------: | ---------------: | --------------: | ------: | -------: |
| 45 ms           | gzip        |    16,233 B | 4,227 to 5,123 B |         1,719 B |   998 B |    721 B |
| 155 ms          | gzip        |    16,233 B |         16,233 B |         3,557 B | 1,990 B |  1,567 B |
| 45 ms           | Brotli      |    15,739 B | 4,095 to 4,968 B |         1,669 B |   998 B |    671 B |
| 155 ms          | Brotli      |    15,739 B |         15,739 B |         3,453 B | 1,990 B |  1,463 B |

The last two columns split the optimized API total by direction. Reuse cut the 19 requests to two or four. The `--check` option requires at least 50% fewer API bytes than the first version. This benchmark also saved 59% to 78% against the pause-only version.

The initial page includes the framework runtime. These are the gzip totals for the **whole visit**.

| Integration | Every input | Reuse at 45 ms | Reuse at 155 ms |
| ----------- | ----------: | -------------: | --------------: |
| HTML        |    25,573 B |       11,225 B |        13,063 B |
| React       |    92,231 B |       77,900 B |        79,738 B |
| Angular     |    57,693 B |       43,193 B |        45,031 B |
| Vue         |    49,918 B |       35,557 B |        37,395 B |
| Solid       |    33,964 B |       19,603 B |        21,441 B |
| Svelte      |    37,222 B |       22,850 B |        24,688 B |

The 50% goal for the whole visit holds only for HTML at the faster typing speed. Measure your own endpoint with representative query lengths and cache hit rates.

## A page that works without a framework runtime

A standalone search page can serve the same HTML regardless of the framework on the rest of the site. Try the [native form](form.mjs) with the packed examples from the earlier steps.

```sh
node scripts/serve-directory.mjs ../kit95-apps
```

Open the loopback address in the terminal. The server renders a styled TextInput and Button. With scripts disabled, enter a name and press Search. Choose Add beside a name and email. Repeat to add another person. Remove works on the selected list.

Choose **Review selection** to send the selected IDs to the server in order. The server looks up the reviewers, ignoring unknown and repeated IDs. **Edit selection** takes you back with the same reviewers. A separate form keeps unfinished search text out of the review URL.

The [optional script](enhance.ts) mounts TokenField inside the review form and sets `name: 'id'`. TokenField adds a hidden field for each reviewer. The browser sends the same IDs with or without JavaScript.

If someone focuses the form or types a query before the script loads, the script leaves that form in place. Result pages stay native. Append an app name such as `angular` to the command to run the interactive adapter instead.

The demo sends queries and selected fixture IDs in GET requests. It keeps no server session and sends no invitations. URLs can appear in history and logs. For a private directory, use authenticated requests, keep sensitive selections out of URLs and check access on the server.

### Measure the whole visit

```sh
node scripts/check-directory-form.mjs ../kit95-apps
node scripts/measure-directory.mjs ../kit95-apps --progressive --check --output=visits.json
```

The first command checks keyboard selection, early edits and both ways to review a list in Chromium, Firefox and WebKit. The second runs the same JavaScript search workflow as the six clients. Measurement stops after the last selection, before the review request. It measures the shared page once per speed and codec and compares it with each client. The Vite builds in this comparison omit the module preload polyfill for ES2026 browsers.

The shared page inlines its built styles and script. This saves two asset requests on a cold visit. A site with repeat visitors may benefit from cached assets instead. Sites with a Content Security Policy can allow the fixed script and style by hash or serve separate files.

Chromium 156 on Linux used the packed build at `ece46a7`. One request fetched the page, including the optional script, even with JavaScript disabled. These totals include every subsequent search in the **enhanced** workflow. A native form submission loads a new document and has a different cost.

| Interval | Codec  |    Sent | Received | Whole visit |
| -------- | ------ | ------: | -------: | ----------: |
| 45 ms    | gzip   | 1,643 B |  8,592 B |    10,235 B |
| 155 ms   | gzip   | 2,635 B |  9,438 B |    12,073 B |
| 45 ms    | Brotli | 1,643 B |  8,031 B |     9,674 B |
| 155 ms   | Brotli | 2,635 B |  8,823 B |    11,458 B |

Here is how much the shared page saved against each application across those four runs. The last column isolates what changes when the app already reuses search results.

| Compared with | Every input | Pause only | Pause and reuse |
| ------------- | ----------: | ---------: | --------------: |
| HTML          |  52.3–60.2% | 23.1–52.9% |        5.6–6.9% |
| React         |  86.8–88.9% | 86.8–87.2% |      84.6–86.8% |
| Angular       |  79.1–82.7% | 77.6–79.5% |      73.2–76.8% |
| Vue           |  75.7–79.9% | 72.8–76.2% |      67.5–71.7% |
| Solid         |  64.1–70.3% | 52.8–64.8% |      42.9–48.1% |
| Svelte        |  67.3–73.0% | 58.9–68.0% |      50.5–55.8% |

With `--progressive --check`, the shared page must use at most half the whole-visit bytes of each **every-input** client. The HTML comparison saved most of its bytes through fewer API requests. Against optimized HTML, inlining saved about 700 bytes on the wire. The extra form markup increased received bytes slightly. Fewer request headers accounted for the net saving.
