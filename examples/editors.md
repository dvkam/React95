# Keep edits when a framework hydrates a print form

The print editor lists three files in a table. Each file has a title in the table and a notes field in its own section. You can edit all six fields and follow the section links before the page loads JavaScript.

After hydration, the links become tabs. Reverse order moves the files and their tabs together. Press Ctrl+Enter while editing a field to reverse the order without leaving the field.

| Framework | Template                               | Server                                        | Browser                                            | When the new order is ready              |
| --------- | -------------------------------------- | --------------------------------------------- | -------------------------------------------------- | ---------------------------------------- |
| Vue       | [App.vue](vue/editor/App.vue)          | [renderToString](vue/editor/server.js)        | [createSSRApp](vue/editor/client.js)               | `nextTick`                               |
| Svelte    | [App.svelte](svelte/editor/App.svelte) | [render](svelte/editor/server.js)             | [hydrate](svelte/editor/client.js)                 | `tick`                                   |
| Solid     | [App.tsx](solid/editor/App.tsx)        | [renderToString](solid/editor/server.js)      | [hydrate](solid/editor/client.js)                  | `createEffect` watching the file list    |
| Angular   | [app.html](angular/editor/app.html)    | [renderApplication](angular/editor/server.js) | [provideClientHydration](angular/editor/client.ts) | [afterNextRender](angular/editor/app.ts) |

## Give each field one owner

Use native table elements when a cell contains a framework component or a field that the framework updates. Each template uses the classes in `kit95/table.css`. The table has a caption, column headers and a row header for each file. The framework renders the inputs on the server and attaches their event handlers in the browser.

Use the same file ID for the row, link and section keys in their separate lists. With an index key, a draft can move to the wrong file after a sort.

The examples leave the input values in the form. Their input handlers update the status line. If you bind a field to application state, read any early edits before writing a value back. Read `new FormData(form)` to include notes in inactive sections.

## Connect the tabs after hydration

Each file has a link and a named section. The fragment in `href` matches the section ID. The section gets its name from the link.

```html
<nav class="kit95-tabs" aria-label="Print notes">
  <div class="kit95-tab-row">
    <a class="kit95-tab" id="tab-map" href="#panel-map">Map</a>
  </div>
</nav>
<section class="kit95-tab-body" id="panel-map" aria-labelledby="tab-map">
  <label for="notes-map">Map notes</label>
  <input id="notes-map" name="notes-map" />
</section>
```

Pass the parent of the navigation and sections to `enhanceTabs` from `kit95/tabs/enhance`. The controller reads the existing links. An edit in a section takes priority over a different fragment in the address. Call `destroy()` when the framework removes the editor.

Chromium and WebKit can follow the initial fragment after hydration. The browser then blurs the field the visitor just edited. The [shared example](shared/editor.ts) checks focus again when the page finishes loading.

The example also saves the focused node before a reorder. After the framework moves the nodes, the example saves the visible section's ID and disconnects the old controller. It returns focus only if the field is still in the form and focus fell back to the body. It then connects the tabs in their new order. Passing the saved ID as `initialPanelId` keeps the section open even when the button or a table field has focus. Reordering leaves the URL and browser history alone. Waiting until after that last step to restore focus can hide the edited field.

## Run the examples

Use Node 26 and an installed Chrome or Chromium. Start at the repository root.

```sh
pnpm run build
pnpm run verify:package --examples ../kit95-apps
node scripts/check-editors.mjs ../kit95-apps
```

The [browser check](../scripts/check-editors.mjs) builds the editors in the installed apps. Serve an app's `dist/editor` directory as the site root. For Angular, serve `dist/editor/browser`. Each page holds edits in memory until you reload it.

The check first follows links with JavaScript off. It then delays each browser entry while it fills a title, edits notes and selects part of the text. After hydration and a reorder, it checks that the original inputs, drafts, selection and focus survive. It also checks the arrow keys in the new order and edits a field in each part of the form. Add `--all-browsers` to run Chromium, Firefox and WebKit after [installing the browsers](README.md#release-checks).
