# Styled controls

Kit95 supplies the markup, keyboard behavior and Windows 95 styles. Your app supplies the data and applies changes. Import a theme once, set `data-kit95-theme="original"` on a parent and load a stylesheet for each control you use. You can also load all control styles with `kit95/controls.css`.

## Start with plain HTML

Add `<div id="filters" data-kit95-theme="original"></div>` to the page. This example starts with two of three files visible. Removing the owner filter shows all three.

```js
import 'kit95/themes/original.css';
import 'kit95/filter-bar.css';
import { mountFilterBar } from 'kit95/filter-bar/dom';

const options = {
  filters: [{ id: 'owner', label: 'Owner, Me' }],
  resultCount: 2,
  totalCount: 3,
  onRemove: showAll,
  onClear: showAll
};
const bar = mountFilterBar(document.getElementById('filters'), options);

function showAll() {
  bar.update({ ...options, filters: [], resultCount: 3 });
}
```

Call `bar.destroy()` when the page releases the host. For a working editor and preview, see the [plain HTML app](html/controls/main.ts).

## Choose an adapter

For each control, use its package path and the suffix in the table. For example, import `connectVersionCompare` from `kit95/version-compare/angular` and load `kit95/version-compare.css`.

| App                    | FilterBar import           | How to render it                                                                                                                                      |
| ---------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Plain HTML](html)     | `kit95/filter-bar/dom`     | `mountFilterBar(element, options)` returns `update` and `destroy`.                                                                                    |
| [React 19](react)      | `kit95/filter-bar/react`   | `<FilterBar {...options} />` renders on the server and hydrates in the browser.                                                                       |
| [Vue 3.5](vue)         | `kit95/filter-bar/vue`     | `<FilterBar :options="options" />` watches for a new options object.                                                                                  |
| [Angular 22](angular)  | `kit95/filter-bar/angular` | Call `connectFilterBar(host, () => options())` in the constructor. Use a `viewChild<ElementRef<HTMLElement>>('host')` signal for `<div #host></div>`. |
| [Solid 2](solid)       | `kit95/filter-bar/solid`   | Set `const filters = createFilterBar(() => options())` and render `<div ref={filters} />`.                                                            |
| [Svelte 5.32+](svelte) | `kit95/filter-bar/svelte`  | Use `<div {@attach attachFilterBar(() => options)}></div>`.                                                                                           |

The Vue, Angular, Solid and Svelte adapters mount the DOM control in the browser and handle cleanup. Give them a fresh options object when state changes. Earlier Svelte 5 apps can use the DOM mount as an action.

## FilterBar

Use stable filter IDs. Add `addFilterConfig` to show the built-in editor or supply your own trigger through `addTriggerSlot`. Apply commits a draft. Escape cancels it. Removing a filter moves focus to the next filter, the previous filter or the add button.

Keep the last result count visible with `busy: true` while a search runs. Discard outdated responses in the app. Pass the latest count and clear `busy` together. Set `liveAnnouncement` to customize the spoken result.

## VersionCompare

Pass `before` and `after` with a label, image URL (`src`), alt text, width and height. Describe the actual change in `description`. Store the value received by `onRevealChange` and pass it back as `reveal`. At 0% you see the after image. At 100% you see the before image.

Home and End reach those endpoints. The step buttons move five percentage points. Set `disablePreviewDrag` to keep scrolling available over the preview. Different aspect ratios use separate fitted frames. A failed image gets a retry button. Use `onRetryPreview` to refresh its URL or reset an app-supplied `failed` flag.

## TokenField

Load `kit95/token-field.css`. The control keeps the search input separate from the list of selected people. Pass `value`, `query` and `suggestions`. Store the arrays from `onChange` and the draft from `onQueryChange`. Use a stable ID for each person and include their email address so people who share a name are distinguishable.

Arrow keys highlight a suggestion. Enter adds it. Escape closes the list and keeps the query. Backspace in an empty input focuses the last removal button. For a remote directory, supply `busy`, `error` and `onRetry`. Apply only responses for the latest search.

## PresenceGroup

Load `kit95/presence-group.css`. Pass `people`, `connection`, `lastUpdated` and `maxVisible`. The roster shows initials if an avatar fails. The disclosure reveals additional people. Supply `onRefresh` to let users request a new snapshot and update the roster in your app. Keep access permissions separate from presence.

See [the directory and snapshots](shared/people.ts) for example data.

## Measure the six example apps

Use Node 26 and Chrome. Set `CHROMIUM_PATH` for another Chromium executable. From the repository root, choose a new directory outside the checkout.

```sh
pnpm run build
pnpm run verify:package --examples ../kit95-apps
node scripts/measure-controls.mjs ../kit95-apps
node scripts/measure-controls.mjs ../kit95-apps --brotli
```

The script runs the [same interactions](README.md#artwork-controls) from three cold browser contexts per app. Each snapshot counts HTTP/1.1 request and response bytes, including headers, at the local server. Compare initial load and the full interaction within each app. Totals include the framework runtime, app code, embedded images and styles. The fixtures use local data, so they measure no directory or file API traffic.
