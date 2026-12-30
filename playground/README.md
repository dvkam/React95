# Kit95 playground

[Build Kit Explorer](../apps/explorer/) to compare Kit95, Kit2000, KitXP and KitVista. The combined build adds a Compare kits link to Framework adapters. Open `/kits/index.html` to go straight to the comparison. The commands below work with Kit95 alone. For the other three kits, use Explorer's Guide to find the [Windows display check](../docs/windows-checks.md) and [screen reader steps](../docs/device-checks.md).

Run `pnpm run playground` from the repository root after installing the dependencies. Use `pnpm run build:playground` for the production files in `playground-dist/`.

## Accessibility

Press Tab once to reach **Skip to main content**. Press Tab again to reach **Accessibility** in the title bar. Changes take effect as you make them. **Done** and Escape return focus to the button. The playground saves these choices in this browser when local storage is available. **Reset playground state** keeps them. Use **Restore defaults** in the dialog to clear them.

- **Stronger keyboard focus** adds a black and white outline in the playground and its embedded previews. Forced colors use the system highlight.
- **Reduce motion** stops overlay animations, progress transitions and the animated hourglass. The system preference still applies when the box is clear. In your own app, put `data-kit95-reduced-motion` on an ancestor of Hourglass or ProgressBar. Remove the attribute to follow the system again.
- **Start new tabs at the live example** opens each live component at `#example`. Orca can start at the heading and follow the first Tab press. Clear the box to open the full page without a fragment. This setting leaves the current preview and any edits in place.
- **Mute routine status bar announcements** keeps messages visible. Upload retries, results and component announcements still reach the screen reader.
- **Show new tray alerts for 30 seconds** extends the usual five seconds. The tray shows the three most recent alerts.

New tabs use the original theme and the device's motion preference. The stronger outline and the playground motion override apply inside the playground.

## Resize the inbox

Open **Examples** and select a message in **Resizable inbox**. Drag the divider or use **Shrink list** and **Grow list**. Focus the divider to use the arrow keys. Home and End take the list to 20% and 80% of the available space. **Reset panes** returns it to 44% and keeps the selected message.

The panes stack when the inbox is narrower than 520 CSS pixels. Use Up and Down in that layout. In a right-to-left layout, Left grows the list on the right. The inbox is a playground example. It adds no package export.

## Styles and themes

The [page](./index.html) loads the reset, shared Kit95 controls and [playground layout](./src/styles.css) from one stylesheet. Examples loads its [remaining styles](./src/views/examples.css) on first use. Docs and Themes load their code when you open them. The workbench keeps the command palette ready for Ctrl+K. The [theme wrapper](./src/PlaygroundTheme.tsx) sets the active palette on its own element with `themeToCssVariables`. This lets the app switch themes without replacing the stylesheet or changing the rest of the document.

In a React app with the packed library, import the theme you want once in the entry module. Omit the reset if your app supplies its own.

```tsx
import 'kit95/reset.css';
import 'kit95/themes/original.css';
import 'kit95/controls.css';
```

Open **App setup** in the workbench to copy the imports for the current theme. Save the **Component JSX** example in `Example.tsx` next to that file. **Docs** also includes a complete example and optional font declarations.

### Check text and link contrast

Open **Themes** and choose a palette. The table shows normal text, links and visited links on material and canvas. Use the background and text tokens as a pair. A field uses `--kit95-canvas` with `--kit95-canvas-text`. A window uses `--kit95-material` with `--kit95-material-text`.

Matrix, Polarized, Toner, Too Sexy and Violet Dark mix dark and light backgrounds. No single link color reaches 4.5:1 on both. Their links inherit the surrounding text color with `currentColor`. Keep the underline so readers can recognize a link. The table uses the visited token directly because browsers hide browsing history from computed styles.

For a selection, check both text colors on the hover background. Menus and trees use the inverted material text. Tables, calendars and Select use the inverted canvas text. Progress labels use canvas text on the empty track and inverted material text on the fill.

Check both title bars. The table reports the lowest contrast it finds at 257 points along each gradient. Modern Dark uses a transparent inactive bar, so its title sits on the window's material color.

These checks cover the listed colors. Recheck custom backgrounds, focus indicators and images in the final layout.

## Earlier transfer measurements

The font and theme changes in `3552b6a` saved **35,115 bytes** on the initial workbench. Opening Examples downloaded the deferred controls. After a visit to all five views and one theme change, the saving was 14,977 bytes with caching disabled. Only the separate 59-theme test reached the 50% target. These measurements predate the static control styles.

| Journey                         | Before at `a14a075` | After at `3552b6a` | Requests before | Requests after | Savings |
| ------------------------------- | ------------------: | -----------------: | --------------: | -------------: | ------: |
| Initial workbench               |           191,570 B |          156,455 B |               4 |              4 |   18.3% |
| All views with one theme switch |           205,899 B |          190,922 B |               6 |              5 |    7.3% |
| All views with cacheable assets |           191,651 B |          191,030 B |               4 |              5 |    0.3% |
| All views with all 59 themes    |         1,022,652 B |          190,922 B |             120 |              5 |   81.3% |

The browser used to request both fonts again whenever the theme changed under `no-store`. The [page](./index.html) now declares the fonts once. Browsers that cache the fonts already avoid those repeat downloads. The cacheable run used `public, max-age=31536000, immutable` on hashed assets.

The [production build](./vite.config.mjs) shares token names across themes and stores each distinct color once per theme. Run `pnpm exec vitest run playground/src/themeBuild.spec.tsx` to compare every compiled theme with the source, including the extra `background` field in two themes.

### Measurement steps

1. Build both revisions with Node 26.13.0 and Vite 8.4.6. Serve the production files over local HTTP/1.1 with gzip level 6 and `Cache-Control: no-store`. Count all bytes read and written on server sockets, including headers, framework code, embedded CSS and fonts.
2. Open a fresh Chromium 156.0.8078.79 context with service workers blocked. Measure the first load after 500 ms of network inactivity.
3. Edit TextInput, check the generated code and switch tabs with Right. Use Ctrl+K to open Working examples. Retry map.png and wait for all three transfers to finish. Sort the catalog by group.
4. In Theme studio, show all 59 themes, search for Tokyo and apply Tokyo Dark. Open Docs and setup, check the theme in the snippet and return to the workbench. Include traffic through another 500 ms and page close. The transfer example runs locally and makes no upload requests.

The first two rows show medians of five runs each at 1366 by 850 and 320 by 700 pixels on Linux. All byte counts agreed. Screenshots matched at nine points on each viewport. The last two rows each use one desktop run. The last run checked all 59 themes, starting with Original and applying Tokyo Dark last.

## Compare framework adapters

Choose a theme in the toolbar to restyle the running example. The embedded app keeps its selected tab and form edits. You can try every shipped theme without loading another stylesheet. Opening the example in its own tab uses the original theme, just like the unmodified source. The preview shows the stylesheet import to change in your app.

Open **Adapters** or press Ctrl+K and search for a framework. The regular playground loads the selected source file on demand. Pick a file to see the entry point, page markup, shared data or styles. Copy file copies the complete source. If the browser denies clipboard access, the source stays selected for manual copying.

To include live previews, run these commands from the repository root. Start with a new directory for the installed examples.

```sh
pnpm run build
pnpm run verify:package --examples ../kit95-apps
node scripts/build-adapter-playground.mjs ../kit95-apps
node scripts/check-adapter-playground.mjs ../kit95-apps
pnpm run preview:playground
```

Serve the whole `playground-dist` directory as the site root. The six apps in `adapters/` can open in separate tabs. All five framework apps also need files in `catalog/js/`. Only the selected tab loads its app. Switch tabs with Left or Right Arrow, or press Home or End. Switching apps starts a new session. Use **Open in new tab** to compare two apps side by side.

The Example menu lists the full Artwork app and 34 individual controls. Choose a control, then switch tabs to keep the example and change frameworks. The preview loads the selected component and its CSS. The file menu shows the source used to compile that preview and the corresponding stylesheet.

To reuse a component, put `<app-root></app-root><output></output>` in a page with `data-kit95-theme="original"` on the HTML element. Load the stylesheet and run the example with the matching framework. Svelte examples export a component that you mount inside the host. The menu, save button, transfer queue and file picker simulate local actions.

Choose **Print ticket** to try eleven Kit95 controls without client JavaScript. **Download HTML** saves the original form with its styles. Open that file to fill it in and print it offline. Preview edits and theme changes stay in the playground. See [the build steps](../examples/html/README.md#print-a-ticket-without-javascript) to change the template.

### Quick reference preview

In the packed playground, choose **Adapters → Quick reference** or open `/reference.html`. The first request loads the chooser, its script and its styles in one file. Choose a control or the Artwork app to load its example and source. Links from the full playground keep the selected example. Quick reference uses the original theme. **Full playground** opens the workbench.

Press Tab and then Enter to skip to the component list. **Accessibility** shares the five playground settings across tabs on the same origin. Changes to focus outlines and motion apply to the current example without resetting it. The alert duration applies only to the full playground tray. Muting routine announcements keeps copy feedback and errors audible.

Open `/reference.html#HTML/live/artwork` to compare all six Artwork apps without the workbench. Use **Adapter** to switch frameworks. **Source** lists the entry file, markup and shared data. For code alone, open `/reference.html#Angular/source/artwork` and choose **Run example** when you need the live controls.

Try `/reference.html#Vue/live/date-picker` to share a live example. Back and Forward restore the adapter, preview mode and component. Reset starts the current example again. Edits stay in the preview until you leave it.

The **Preview** menu starts on **Prefer static HTML**. Choose **Live** to open the selected adapter every time. Choose **Source first** to read the code before you run it. Try `/reference.html#React/source/date-picker`. The browser fetches the reference page and the example source. **Run example** loads the framework and component in the same page. **Open in new tab** loads the live page separately. Changing components or reloading a source link returns to the code.

With scripts disabled, it lists links to the standalone files. Live sizes count compressed scripts and styles before caching. Static sizes count the entire compressed file.

### Open an example without JavaScript

Choose **Prefer static HTML** before picking an example. For 25 controls, the preview and source viewer share one HTML file with inline CSS. The header reads **Static HTML preview**. **Reset example** restores the original values. Choose **Live** to compare adapters again. The playground remembers your last framework.

Try `/reference.html#HTML/static/date-picker` to use the browser’s date field. Choose **Live** to open the Windows 95 calendar for your selected framework.

Choose **Anchor** to follow a link to the instructions. Try editing **TextInput**, changing **ColorInput** or moving **Slider** to its maximum. The browser handles those changes. **Download HTML** saves the original file. You can also download it from a live preview that has a static version.

Try the same task in a static example and a live one.

| Example     | What works offline                                             | What the live adapter adds                            |
| ----------- | -------------------------------------------------------------- | ----------------------------------------------------- |
| NumberInput | Type a number or step with the arrow keys.                     | Kit95 step buttons and change callbacks               |
| Select      | Choose a paper size in the browser's native picker.            | A custom menu with a separate highlight and selection |
| Tabs        | Follow links to General and Paper. Both sections stay visible. | A tab list with arrow keys and one visible panel      |
| TreeView    | Open and close Files with a native disclosure.                 | Tree navigation and file selection                    |

The [build](../scripts/build-adapter-playground.mjs) uses the [server helpers](../examples/html/offline.mjs) for fields, links, sections and the table. It renders TreeView and 13 display controls in a temporary document. The other nine examples need the selected framework to run. Switch to a live example to test its bindings. For server rendering and client startup, see [the adapter checks](../examples/server-controls.md).

The default preview check opens each static file with JavaScript disabled. It also exercises the full app, Button, Tabs and TokenField in each framework. Add `--all-browsers --catalog` to check every example, source file and stylesheet in Chromium, Firefox and WebKit.

The numbers below each Artwork preview count its HTML, CSS and JavaScript response bodies at gzip and Brotli level 6. They include the framework runtime. The host playground, code viewer and HTTP headers are separate. A regular `pnpm run build:playground` replaces this build with the source viewer.

### Measure a component preview

Each live component preview reports the compressed size of its JavaScript and CSS, including the framework. Static previews report the size of the complete HTML file. The build counts each shared file once per preview. The live preview numbers exclude the HTML that displays them. Switch frameworks to compare the same example.

Run these commands after building the live previews. The measurement script visits all 204 examples in Chromium. It prints one JSON record per visit. An uncached visit must match the preview's size for JavaScript and CSS.

```sh
node scripts/measure-catalog.mjs ../kit95-apps > previews.jsonl
node scripts/measure-catalog.mjs ../kit95-apps --cache > tour.jsonl
node scripts/measure-catalog.mjs ../kit95-apps --prefer-static > static.jsonl
node scripts/measure-catalog.mjs ../kit95-apps --prefer-static --cache > static-tour.jsonl
```

With `--prefer-static`, the script visits the same 34 examples for each of the six integrations. It requests the shared HTML file for each eligible visit and sets `offline` to true in that record. Compare all 204 visits to measure the effect of this choice. Count the 150 static visits separately if you want to compare only the examples that can run without scripts.

Append `--brotli` for Brotli instead of gzip. The `total` field includes HTML and HTTP/1.1 request and response headers on the local server. It excludes the parent playground, source viewer, TLS and packet headers. The browser reuses connections.

The default run disables caching. The cached tour visits every component in HTML, React, Vue, Angular, Solid and Svelte in that order. Later previews can reuse a framework or stylesheet. Compare totals for the whole tour. For example, the HTML previews fetch the stylesheets before React gets a turn.

### Measure runtime reuse

The packed build gives identical JavaScript files the same URL under `/catalog/js/`. The playground, React Artwork and React component previews import one copy of React and React DOM. Each document still runs its own code and owns its state. A direct visit to an example loads its own runtime even if the playground has never opened.

Angular, Vue, Solid and Svelte each share one runtime between Artwork and the 34 component previews. Artwork preloads that runtime and includes its CSS in the HTML. The browser requests three files for the app. The source viewer makes a separate request. The packed Vue examples use the Composition API, so this build excludes the Options API. This setting does not affect apps that install Kit95.

Deploy the generated `_headers` file on hosts that support it. On other hosts, set `Cache-Control: public, max-age=31536000, immutable` on `/catalog/js/*`. These filenames contain a content hash. Allow the browser to revalidate HTML, source files and stylesheets with stable names. Keep the previous build's hashed files available while old pages can still reference them.

Run the following checks after the packed build.

```sh
node scripts/measure-preview-runtime.mjs ../kit95-apps > runtime.jsonl
node scripts/measure-preview-runtime.mjs ../kit95-apps --no-cache > uncached.jsonl
node scripts/measure-preview-runtime.mjs ../kit95-apps --source-first > activation.jsonl
node scripts/measure-preview-runtime.mjs ../kit95-apps --reference > reference.jsonl
```

The first two runs open the playground and the HTML Artwork app in a fresh Chromium context for each adapter. They switch to that adapter, open DatePicker, switch to Button and return to DatePicker. The third run opens each adapter's DatePicker source link and records **Run example** separately. The fourth run repeats the first journey in Quick reference with live previews and the same source files. Add `--brotli` for Brotli. To measure an older build, set `KIT95_PLAYGROUND` to its output directory.

Each row counts one step. The `total` includes the source viewer and HTTP/1.1 traffic in both directions. The `body` counts compressed response bodies. The `runtime` field counts requests for React, including the playground shell. The `adapterRuntime` field counts requests for the selected framework’s shared runtime. For React, both fields count the same requests. The local server allows ten minutes of caching for JavaScript and CSS unless you pass `--no-cache`.

At `430b83b`, Chromium 156 with gzip measured 244,851 bytes on the React route compared with 381,614 at `91b751e`. Opening the playground and default HTML app cost 1,111 extra bytes. The browser then reused React for Artwork and both component previews. With caching disabled the same route used 541,292 bytes compared with 542,348. Direct visits to all 204 live previews with caching enabled used 1,004,140 bytes compared with 1,024,201.

The table compares the Angular and Vue builds with `430b83b` in Chromium 156. The first column of measurements counts the DatePicker step after Artwork. The next two count the entire route, including the playground and default HTML app. All values are bytes on the wire with gzip.

| Adapter | DatePicker after Artwork | Full route with cache | Full route without cache |
| ------- | -----------------------: | --------------------: | -----------------------: |
| Angular |          50,182 → 16,897 |     315,589 → 276,816 |        396,331 → 394,322 |
| Vue     |          43,431 → 16,066 |     295,172 → 268,381 |        363,451 → 359,234 |

For a direct visit with an empty cache, the DatePicker build budget counts only compressed JavaScript and CSS. Angular grew from 43,850 to 45,001 bytes against a limit of 45,500. Vue fell from 37,247 to 35,666 bytes against a limit of 38,500. Across 34 direct visits per framework, Angular kept the same 182 requests and Vue dropped from 181 to 177.

### Transfer at the Kit95 API freeze

The packed Angular examples start an Angular application on existing HTML hosts. Angular owns the signals, render effects and cleanup. The browser skips the extra root component. The Solid and Svelte previews share their runtime and field helpers. Each preview bundles its smaller helpers to save requests. Only the packed Svelte examples require runes.

These measurements compare the build at `60c0adb` with the freeze build. The first column counts gzip JavaScript and CSS for a direct visit to DatePicker. The second counts the additional HTTP traffic when opening DatePicker after Artwork. The last counts requests across 34 uncached previews.

| App     | Cold DatePicker |   After Artwork |  Requests |
| ------- | --------------: | --------------: | --------: |
| Angular | 45,001 → 42,716 | 16,897 → 15,848 | 182 → 171 |
| Solid   | 21,315 → 20,292 | 27,506 → 13,883 | 177 → 144 |
| Svelte  | 25,145 → 24,348 | 31,335 → 13,922 | 177 → 144 |

All 204 uncached direct visits together fell from 6,858,410 to 6,732,992 bytes. With caching, the same tour grew by 143 bytes to 1,002,104. Inlining helpers can cost bytes when visiting many components. HTTP/2 header compression can also change the value of removing a request.

Each row below sums six journeys, one per integration with a fresh Chromium cache. The full playground includes the workbench, theme picker and other tools. Quick reference opens the same live examples and source files without those tools. Neither route uses the static fallback in this comparison.

| HTTP/1.1 bytes       | Earlier playground | Full playground | Quick reference |
| -------------------- | -----------------: | --------------: | --------------: |
| gzip with caching    |          1,545,377 |       1,422,924 |         630,784 |
| Brotli with caching  |          1,460,799 |       1,350,052 |         602,741 |
| gzip without caching |          2,148,630 |       2,041,094 |       1,180,710 |

The playground and initial HTML Artwork app fell from 190,561 to 175,844 gzip bytes. Loading Docs, Themes and Examples later shifts some work to navigation. Visiting every workbench screen, including the command menu, cost about 2.6 KB more in the same session.

The measurement script caps the six cached gzip journeys at 1,500,000 bytes for the full playground and 772,688 for Quick reference. Only Quick reference met the 50% reduction goal on this route. The cold Angular DatePicker budget is back to 43,850 bytes.

### Transfer with Kit Explorer installed

The first step opens Adapters in the Kit95 workbench and waits for the HTML Artwork app. The workbench offers a link to [Kit Explorer](../apps/explorer/). The four-kit comparison loads when you follow the link. The [Explorer measurements](../docs/explorer-transfer.md) cover that separate visit.

We repeated the six journeys in Chromium 156 with the new accessibility settings. The table counts HTTP/1.1 bytes. Use `--brotli` or `--no-cache` with [the measurement script](#measure-runtime-reuse) to repeat the second and third rows.

| Encoding and cache   | Full playground | Quick reference |
| -------------------- | --------------: | --------------: |
| gzip with caching    |       1,424,010 |         631,186 |
| Brotli with caching  |       1,350,880 |         603,149 |
| gzip without caching |       2,042,276 |       1,181,208 |

The first step used 176,009 gzip bytes for the full playground and 32,419 for Quick reference. Both six-visit totals with gzip and caching stayed below their budgets.

## Redistribute the production files

Keep the license and font notices with a build. The workbench includes `KIT95-LICENSE.txt` and `FONT-CREDITS.txt`. A regular Vite build writes `LICENSES.md`. A packed build collects runtime licenses before it combines the preview bundles and writes `LICENSES.txt` and `ANGULAR-LICENSES.txt`. [Kit Explorer](../apps/explorer/) has its own `kits/LICENSES.txt`.
