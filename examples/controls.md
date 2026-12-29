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

## Buttons, links and form fields

[Build a form](fields.md) with Button, Anchor, TextInput, Checkbox and Radio. Their paths are `button`, `anchor`, `text-input`, `checkbox` and `radio`. Each supports the six imports above. For example, Vue exports `TextInput` from `kit95/text-input/vue` and Angular exports `connectCheckbox` from `kit95/checkbox/angular`.

For buttons that use the default variant, import `kit95/button-default.css`. It includes all sizes, primary and pressed states, keyboard focus and disabled styles. The six Artwork examples use this smaller file. Import `kit95/button.css` instead when the page also uses raised, flat, thin or menu buttons.

## Other families

Use the same suffixes for these controls. The examples list the stylesheet and module paths.

- [Pickers and menus](pickers.md) covers Select, MenuList, Tooltip, Slider, DatePicker and ColorInput.
- [Files, tables and trees](data-controls.md) covers FileDropField, TransferQueue, Table and TreeView.
- [Layout controls](layout.md) covers AppBar, Avatar, Counter, Frame, GroupBox, Handle, Hourglass, Monitor, ProgressBar, ScrollView, Separator, Toolbar and Window. Import GroupBox from `kit95/groupbox` and ScrollView from `kit95/scrollview` before adding the renderer suffix.

## Tabs

Load `kit95/tabs.css` and give each tab a unique string value. Kit95 keeps inactive panels mounted. Try editing the number of copies, switching to Paper and returning to Tray 1.

```js
import 'kit95/themes/original.css';
import 'kit95/tabs.css';
import { mountTabs } from 'kit95/tabs/dom';

const copies = document.createElement('input');
copies.name = 'copies';
copies.type = 'number';
copies.min = '1';
copies.defaultValue = '1';
copies.setAttribute('aria-label', 'Copies per sheet');

const tabs = mountTabs(document.getElementById('settings'), {
  ariaLabel: 'Print settings',
  defaultValue: 'tray',
  items: [
    { value: 'tray', label: ['Tray ', 1], panel: [copies, ' copies'] },
    { value: 'paper', label: 'Paper', panel: 'A4, portrait orientation.' }
  ]
});
```

In HTML, Angular, Solid and Svelte, `label` and `panel` accept text, numbers, DOM nodes or an array of these. Use each node in one place. Keep the same input across updates to preserve its value and selection. Put interactive controls in the panel. Give an icon-only tab an `ariaLabel`.

If a panel starts with a focusable control, pressing Tab moves focus there. Otherwise the panel gets its own tab stop. Set `panelTabIndex: -1` to skip a panel that starts with a wrapped input. Set `panelTabIndex: 0` to focus the panel first.

| Target       | Options                                                                             |
| ------------ | ----------------------------------------------------------------------------------- |
| Tab list     | `ref`, `className`, `style`, `ariaLabel`                                            |
| Tab item     | `ref`, `className`, `style`, `title`, `ariaLabel`, `ariaDescribedBy`                |
| Item's panel | `panelRef`, `panelClassName`, `panelStyle`, `panelAriaDescribedBy`, `panelTabIndex` |

Use `href` for a link tab. In React and Vue, also set `as="a"`. Disabled links lose their destination. Space activates the link. The browser handles Enter on links and both keys on buttons. For a custom element such as a div, Kit95 handles both keys. Put the key handler on the list if you need to cancel a shortcut before activation.

Call `event.preventDefault()` in the tab's click handler to cancel both selection and navigation. In React and the browser adapters, the handler receives `(value, event)`. In Vue, use `@click.prevent` or cancel the event in `@select`. The list skips `onChange` and Vue leaves `v-model` alone.

If your router handles navigation and the tab should still select, cancel the event in the list's `onChange(value, event)` instead. For Vue, use `@change` on `Tabs`.

For controlled selection, pass `value` and return the new value from `onChange` through `tabs.update(options)`. Call `tabs.destroy()` when removing the host. Left and Right Arrow skip disabled tabs. Home and End select the first and last available tabs.

| App     | Import                                           | Example                                                   |
| ------- | ------------------------------------------------ | --------------------------------------------------------- |
| React   | `Tab`, `TabBody`, `Tabs` from `kit95/tabs/react` | [Link tabs and panels with IDs](react/controls/main.tsx)  |
| Vue     | `Tab`, `TabBody`, `Tabs` from `kit95/tabs/vue`   | [Bind selection with v-model](vue/src/Artwork.vue)        |
| Angular | `connectTabs` from `kit95/tabs/angular`          | [Connect a computed host signal](angular/src/controls.ts) |
| Solid   | `createTabsRef` from `kit95/tabs/solid`          | [Attach the ref to a host](solid/src/controls.tsx)        |
| Svelte  | `attachTabs` from `kit95/tabs/svelte/attachment` | [Attach the control](svelte/src/Artwork.svelte)           |

The existing `kit95/tabs/svelte` helpers still work without the Svelte runtime. Use the attachment entry with Svelte 5.32 or later.

### Server-rendered sections

Use `kit95/tabs/server` to link sections on a page. Give each section a stable ID that is unique across the document. The server escapes labels and panel text. Every section stays visible and searchable without JavaScript.

```js
import { renderTabs } from 'kit95/tabs/server';

const html = renderTabs({
  ariaLabel: 'Print settings',
  items: [
    { panelId: 'tray', label: ['Tray ', 1], panel: 'Print both sides.' },
    { panelId: 'paper', label: 'Paper', panel: 'A4, portrait orientation.' }
  ]
});
```

For a form, call `renderTabLinks` and write the sections yourself. Each link gets the section ID followed by `-tab` unless you pass an explicit `id`. Match `aria-labelledby` to the link ID.

```js
import { renderTabLinks } from 'kit95/tabs/server';

const links = renderTabLinks({
  ariaLabel: 'Print settings',
  items: [
    { panelId: 'tray', label: ['Tray ', 1] },
    { panelId: 'paper', label: 'Paper' }
  ]
});

const html = `<form id="settings" action="/print">
  ${links}
  <section id="tray" class="kit95-tab-body" aria-labelledby="tray-tab">
    <label>Copies <input name="copies" value="2" required></label>
  </section>
  <section id="paper" class="kit95-tab-body" aria-labelledby="paper-tab">
    <label>Size <input name="size" required></label>
  </section>
  <button type="submit">Print</button>
</form>`;
```

To switch to keyboard tabs, load `kit95/tabs.css` and your theme, then pass the parent of the navigation list and its sections to `enhanceTabs`. Run this after the browser has parsed the sections.

```js
import { enhanceTabs } from 'kit95/tabs/enhance';

const settings = document.getElementById('settings');
let tabs = enhanceTabs(settings);
```

A fragment can link to a section or to a field inside it. Switching tabs updates the address so Back and Forward can revisit a section.

If your router calls `history.pushState` or `history.replaceState`, call `tabs.sync()` after the destination exists. Those history methods do not send a hash change event. For nested sections, call the outer controller first, then the inner one. Each reads the same fragment without writing a history entry. The controller also checks the fragment when a browser restores a cached page.

When you reorder links, save the visible section's ID before disconnecting. Pass it as `initialPanelId` when you reconnect. The controller checks the focused tab or field first, then the requested section ID, then the address fragment. If none match, it opens the first section. Reconnecting keeps the address and browser history intact.

```js
const initialPanelId = settings.querySelector(
  ':scope > [role="tabpanel"]:not([hidden])'
)?.id;
tabs.destroy();
const row = settings.querySelector('.kit95-tab-row');
row.prepend(row.lastElementChild);
tabs = enhanceTabs(settings, { initialPanelId });
```

Hidden fields still submit with the form. If a required field is empty, the controller opens the section with the first invalid field so the browser can focus it. Call `tabs.destroy()` to restore the links and show all sections. The inputs keep their current values.

## NumberInput

Put a host inside a form and give the field a visible label. This example uses `<label for="copies">Copies</label><div id="quantity"></div>`.

```js
import 'kit95/themes/original.css';
import 'kit95/number-input.css';
import { mountNativeNumberInput } from 'kit95/number-input/dom';

const quantity = mountNativeNumberInput(document.getElementById('quantity'), {
  id: 'copies',
  name: 'copies',
  defaultValue: 2,
  min: 0,
  max: 5,
  step: 2,
  required: true
});
```

Use `as` to choose a wrapper element. Pass `className` in React and the DOM options, or `class` in Vue. Set `style` on the wrapper. An explicit `width` takes precedence over `style.width`.

The `ref` option in plain JavaScript, Angular, Solid and Svelte receives the number input itself. React forwards its ref to that field. In Vue, pass `inputRef` to read the field and keep the component ref for `focus`, `blur`, `stepUp` and `stepDown`. A DOM callback receives `null` on release. An object ref stores the field in `current` while mounted.

With `defaultValue`, the browser owns the live value. A reset returns to the default. Use `name` for submission and `form` to associate an external form by ID. The native input checks required, range and step constraints. Use `step: 'any'` to accept arbitrary decimals and disable stepping.

In all six Artwork examples, a step button that changes the value sends a bubbling `input` event and then a bubbling `change` event. Both events come from the number field. The form can read the proposed value with `new FormData(form)`.

React calls `onChange` and Vue emits `update:modelValue` and `change` after the native events. A controlled parent can accept, replace or decline the proposed value. At a limit, the React and Vue components still report the step and skip both native events.

Choose the mount that matches who owns the value. All three functions come from `kit95/number-input/dom`.

- Use `mountNativeNumberInput` in an empty host when the form owns the value. It renders the Kit95 field and step buttons. Read the value on submit or pass `onInput(value, event)` to follow edits. Clearing the field reports `NaN`. The browser handles reset, including cancellation.
- Use `mountClientNumberInput` in an empty host for a controlled `value` or an `onChange` callback. This callback reports steps and commits when focus leaves the control. For a controlled field, call `quantity.update(options)` with the accepted value.
- Use `mountNumberInput` with `hydrate: true` to reuse a server field. Pass `defaultValue` to preserve an early edit or `value` to apply the app's value.

All three mounts accept a complete options object on each `update`. Call `quantity.destroy()` when removing the host. The [Artwork examples](README.md) show how each framework manages the field's lifetime.

| App     | Artwork example                                                              |
| ------- | ---------------------------------------------------------------------------- |
| HTML    | [Remove the field when the panel closes](html/controls/main.ts)              |
| React   | [Pass defaultValue to NumberInput](react/controls/main.tsx)                  |
| Vue     | [Bind NumberInput props](vue/src/Artwork.vue)                                |
| Angular | [Clean up the field with afterRenderEffect](angular/src/controls.ts)         |
| Solid   | [Release the field with onCleanup](solid/src/controls.tsx)                   |
| Svelte  | [Return the cleanup function from the attachment](svelte/src/Artwork.svelte) |

Use the same `kit95/number-input.css` in every app. The existing `kit95/number-input/svelte` entry remains available for custom templates.

## FilterBar

Use stable filter IDs. Add `addFilterConfig` to show the built-in editor or supply your own trigger through `addTriggerSlot`. Apply commits a draft. Escape cancels it. Removing a filter moves focus to the next filter, the previous filter or the add button.

Keep the last result count visible with `busy: true` while a search runs. Discard outdated responses in the app. Pass the latest count and clear `busy` together. Set `liveAnnouncement` to customize the spoken result.

For a custom trigger in a browser adapter, pass a button element to `addTriggerSlot`. Reuse the same button on updates to keep keyboard focus. A string appears as plain text. React accepts a React node. Use `className` and `style` to style the bar and `ref` to access its root element.

## VersionCompare

Pass `before` and `after` with a label, image URL (`src`), alt text, width and height. Describe the actual change in `description`. Store the value received by `onRevealChange` and pass it back as `reveal`. At 0% you see the after image. At 100% you see the before image.

Home and End reach those endpoints. The step buttons move five percentage points. While a step button has focus, the readout announces the percentage the app accepts. Dragging the preview silences the readout. The slider reports both percentages.

Set `disablePreviewDrag` to keep scrolling available over the preview. Different aspect ratios use separate fitted frames. A failed image gets a retry button. Use `onRetryPreview` to refresh its URL or reset an app-supplied `failed` flag.

Use `className`, `style` and `ref` on the comparison root. The root stays in place when a failed preview switches to a retry button or the images need separate frames.

## TokenField

Load `kit95/token-field.css`. The control keeps the search input separate from the list of selected people. Pass `value`, `query` and `suggestions`. Store the arrays from `onChange` and the draft from `onQueryChange`. Update the query in that callback, even when the directory search takes longer. If you decline an edit, the field returns to the last accepted query. Use a stable ID for each person and include their email address so people who share a name are distinguishable.

Set `name: 'reviewer'` to submit each selected ID with the enclosing form. Read them in display order with `new FormData(form).getAll('reviewer')`. The search text stays out of the submission. A disabled fieldset omits its IDs. The app owns the selection, so handle the form's reset event if it should restore an earlier list.

Arrow keys highlight a suggestion. Enter adds it. Escape closes the list and keeps the query. Backspace in an empty input focuses the last removal button. For a remote directory, supply `busy`, `error` and `onRetry`. Apply only responses for the latest search.

Use `className` and `style` on the field. Pass `inputRef` to focus the search input from another control. For example, give an invite button this handler and pass the same object to the field.

```js
const inputRef = { current: null };
inviteButton.onclick = () => inputRef.current?.focus();
```

The browser adapters accept a ref object or a callback. Replacing a ref or removing the control clears the old ref with `null`.

[Search a remote directory](directory/README.md) with the six adapters. The example handles late responses and measures the requests and responses for each search.

### Measure suggestion updates

Save the [packed examples](#measure-the-six-example-apps) before changing TokenField. Run `pnpm run build` again after the change, then compare the two builds.

```sh
node scripts/measure-data-controls.mjs ../kit95-apps . --tokens
```

The script alternates between the first two suggestions and edits one name in place. It checks keyboard focus and the selected option after each change. The medians include layout time across 160 arrow presses and 80 name changes per list size. A separate observer counts DOM mutations for one arrow press.

In Chromium 156, an arrow press used to cause 312 mutations for 100 suggestions and 3,012 for 1,000. Both lists now need five. Only the input’s `aria-activedescendant` and the two rows’ selection states and markers change.

## PresenceGroup

Load `kit95/presence-group.css`. Pass `people`, `connection`, `lastUpdated` and `maxVisible`. The roster shows initials if an avatar fails. The disclosure reveals additional people. Supply `onRefresh` to let users request a new snapshot and update the roster in your app. Keep access permissions separate from presence.

Use `className` and `style` to size the roster. The number of visible people adjusts to the available width. Keep each person's ID stable so a reorder can reuse a loaded portrait.

See [the directory and snapshots](shared/people.ts) for example data.

## Measure the six example apps

Use Node 26 and Chrome. Set `CHROMIUM_PATH` for another Chromium executable. From the repository root, choose a new directory outside the checkout.

```sh
pnpm run build
pnpm run verify:package --examples ../kit95-apps
node scripts/measure-controls.mjs ../kit95-apps --tabs --numbers
node scripts/measure-controls.mjs ../kit95-apps --brotli
```

The script runs the [same interactions](README.md#artwork-controls) from three cold browser contexts per app. Each snapshot counts HTTP/1.1 request and response bytes, including headers, at the local server. Compare initial load and the full interaction within each app. Totals include the framework runtime, app code, embedded images and styles. The fixtures use local data, so they measure no directory or file API traffic.

Add `--tabs` or `--numbers` to measure keyboard response. Each trial warms up with two key presses per control, then records 20 more. The report pools 60 samples per control and app and gives the median and 95th percentile. Timing starts at keydown capture and ends on the first animation frame that sees the expected selection and focus or the updated input value. It includes frame scheduling and excludes paint and presentation. Run each revision with its own scripts and packed examples.

### Performance budgets

The packed example check in CI reuses the six production builds. Each Artwork page can make up to three requests on load and none during the workflow. The table covers the combined response bodies at gzip level 6 and Brotli quality 6, including the framework. Each limit leaves a few hundred bytes above the measured build for variation.

| App        | Gzip limit in bytes | Brotli limit in bytes |
| ---------- | ------------------: | --------------------: |
| Plain HTML |              20,800 |                19,900 |
| React      |              87,200 |                81,600 |
| Vue        |              46,000 |                44,500 |
| Angular    |              59,700 |                57,700 |
| Solid      |              32,000 |                31,000 |
| Svelte     |              33,700 |                32,700 |

For plain JavaScript without a bundler, CI also imports `kit95/number-input/dom` from the packed library. Its JavaScript can load up to five modules totaling 6,300 bytes when compressed separately at gzip level 6. This excludes CSS and HTTP headers.

On each page, the packed check presses Right and Left Arrow on Tabs and VersionCompare and Up and Down Arrow on Copies. The first animation frame callback after each keydown must see the expected focus and updated state. This catches a one-frame delay even when a busy runner has a low frame rate.

For a timed check, use a quiet machine with Chromium at 60 Hz. Run both commands against the unpacked examples from the previous section.

```sh
node scripts/measure-controls.mjs ../kit95-apps --check
node scripts/measure-controls.mjs ../kit95-apps --check --brotli
```

Each command measures both controls. It fails if the 95th percentile exceeds 25 ms for either control in any app. This leaves room above the roughly 16 ms observed on a 60 Hz browser and catches the previous 32 ms Angular delay. Each cold run also has a wire limit of the listed body budget plus 3,000 bytes for HTTP headers in both directions. The three requests used about 2,350 bytes of headers in Chromium 156.

### Time all six Artwork controls

Add `--modern` to include FilterBar, VersionCompare, TokenField and PresenceGroup. Run on a quiet machine. Each of the six apps runs three times with a fresh browser context. Each run discards two warmup keys per control and measures the next 20.

```sh
node scripts/measure-controls.mjs ../kit95-apps --check --modern
node scripts/measure-controls.mjs ../kit95-apps --check --modern --brotli
```

| Control        | Keyboard action | What the first frame must show                                      |
| -------------- | --------------- | ------------------------------------------------------------------- |
| FilterBar      | Enter, Escape   | Focus moves into the editor and back to Add filter.                 |
| VersionCompare | Right, Left     | The value and accessible percentage change together.                |
| TokenField     | Down twice      | The input points to the selected Design or Legal suggestion.        |
| PresenceGroup  | Enter twice     | The disclosure and the roster agree on whether everyone is visible. |
| Tabs           | Right, Left     | The focused tab is selected.                                        |
| NumberInput    | Up, Down        | The focused field contains the new quantity.                        |

The report includes raw frame counts, milliseconds and summaries for each control. `lateFrames` counts samples that needed another animation frame. With both flags, the check requires zero late samples and a 95th percentile of at most 25 ms. Timing starts in the capturing keydown listener and ends at the first animation frame callback that sees the expected DOM state. It excludes paint and screen presentation.

Keep the workload fixed when comparing revisions. When adding a control to Artwork, record the change per app before revising [the limits](../scripts/control-budgets.mjs). The [store comparison](html/benchmark/frameworks/README.md) measures the separate 50% reduction goal.
