# Render a control before the client starts

Use `kit95/server` to render any of the 34 control families into an HTML fragment. Your server supplies an HTML document and the same DOM mount you use in the browser. The page can use plain HTML, Vue, Angular, Solid or Svelte. In React, render the React component on the server and [hydrate the React tree](./hydration.md).

For a form or a link, [`kit95/fields/server`](./fields.md#render-fields-on-the-server) needs no DOM library. Use [`kit95/table/server`](./data-controls.md#sort-on-the-server) to submit a sort request or [`kit95/tabs/server`](./controls.md#server-rendered-sections) to make every panel reachable by a link. Those pages work without client JavaScript.

## Render a folder list

Share the options between the server and browser. Keep the order and labels the same on the first render.

```js
// folders.js
export const folders = {
  ariaLabel: 'Folders',
  tree: [
    {
      id: 'docs',
      label: 'Documents',
      items: [{ id: 'notes', label: 'Notes.txt' }]
    }
  ]
};
```

This Node example uses `jsdom` on the server. Kit95 leaves that dependency to the application. Create a fresh document for each request. You can render several controls with it. Leave script execution and external resource loading off.

```js
// server.js
import { JSDOM } from 'jsdom';
import { renderControl } from 'kit95/server';
import { mountTreeView } from 'kit95/tree-view/dom';

import { folders } from './folders.js';

export function renderFolders() {
  const page = new JSDOM();
  try {
    return renderControl(page.window.document, mountTreeView, folders);
  } finally {
    page.window.close();
  }
}
```

Place the fragment inside a dedicated host in your HTML response. Include the theme and control stylesheet in the page head. The browser can open Documents and show Notes.txt before any client script runs.

```js
const section = `<div id="folders">${renderFolders()}</div>`;
```

TreeView includes the contents of every folder, even when it starts closed. Only include items the visitor can read. The browser tracks each open `details` element. When the client attaches, Kit95 reads that state and adds tree keyboard navigation. Supply `expanded` to override the visitor's changes.

## Attach a plain browser control

```js
import 'kit95/themes/original.css';
import 'kit95/tree-view.css';
import { hydrateControl } from 'kit95/hydrate';
import { mountTreeView } from 'kit95/tree-view/dom';

import { folders } from './folders.js';

const host = document.getElementById('folders');
const tree = hydrateControl(host, mountTreeView, folders);
```

Call `tree.update({ ...folders, selected: 'notes' })` when the selection changes. Call `tree.destroy()` before removing the host. A static page can omit this script.

## Attach through a framework

Render an empty host in the framework template. Insert the Kit95 fragment in that host on the server before sending the page. Keep the host's children out of the framework's update cycle. Each binding reads a function that returns the current DOM options. It attaches once the host exists, applies updates and releases the control on teardown.

| Framework | Import                                                | How to connect the host                                                                                                                                                      |
| --------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vue       | `useHydratedControl` from `kit95/hydrate/vue`         | In `setup`, create a `shallowRef()` for `<div ref="host"></div>`. Call `useHydratedControl(host, mountTreeView, () => folders)`.                                             |
| Angular   | `connectHydratedControl` from `kit95/hydrate/angular` | For `<div #host></div>`, set `host = viewChild<ElementRef<HTMLElement>>('host')`. Call `connectHydratedControl(this.host, mountTreeView, () => folders)` in the constructor. |
| Solid     | `createHydratedControl` from `kit95/hydrate/solid`    | Set `const attach = createHydratedControl(mountTreeView, () => folders)`. Render `<div ref={attach} />`.                                                                     |
| Svelte    | `attachHydratedControl` from `kit95/hydrate/svelte`   | Set `const attach = attachHydratedControl(mountTreeView, () => folders)`. Render `<div {@attach attach}></div>`.                                                             |

Use one binding per host. For reactive options, read the current signal, ref or store inside the function. Return a new options object when a value changes. TypeScript accepts a generic mount such as `mountSelect<number>` to give the formatter and callbacks a numeric option value.

## Keep a field inside a tab or table cell

Mark the nested host with `data-kit95-slot` on the server. In the browser, pass that same element as the panel or cell content. Kit95 moves the node with its draft and file selection. It returns the node to its original position when you destroy the parent. The slot name is for your selector. Kit95 uses the element itself to track ownership.

```js
// settings.js
export function settings(panel) {
  return {
    ariaLabel: 'Print settings',
    items: [
      { value: 'notes', label: 'Notes', panel },
      { value: 'paper', label: 'Paper', panel: 'A4' }
    ]
  };
}

export const notes = {
  name: 'notes',
  ariaLabel: 'Notes',
  defaultValue: 'Saved'
};
```

```js
// On the server, supply the request's document.
import { renderControl } from 'kit95/server';
import { mountTabs } from 'kit95/tabs/dom';
import { mountTextInput } from 'kit95/text-input/dom';

import { notes, settings } from './settings.js';

const slot = document.createElement('div');
slot.dataset.kit95Slot = 'notes';
slot.innerHTML = renderControl(document, mountTextInput, notes);
const html = renderControl(document, mountTabs, settings(slot));
```

Place the result in a dedicated host inside the form. Load the theme, Tabs and TextInput styles.

```js
import { hydrateControl } from 'kit95/hydrate';
import { mountTabs } from 'kit95/tabs/dom';
import { mountTextInput } from 'kit95/text-input/dom';

import { notes, settings } from './settings.js';

const host = document.getElementById('settings');
const slot = host.querySelector('[data-kit95-slot="notes"]');
const tabs = hydrateControl(host, mountTabs, settings(slot));
const field = hydrateControl(slot, mountTextInput, notes);

function dispose() {
  field.destroy();
  tabs.destroy();
}
```

Keep the slot reference across updates. Each child has its own lifecycle. If all panels must work before scripts load, use [section links](./controls.md#server-rendered-sections) and attach the fields in place.

## What survives attachment

- Anchor, Button, Checkbox, Radio, TextInput, NumberInput, ColorInput, SelectNative and Slider reuse matching server nodes. Keep the same tag, field type, ID, name and form. For NumberInput, use the styled `mountNumberInput`. The client-only number mounts create a new field.
- For an editable draft, supply `defaultValue` or `defaultChecked`. The field keeps its focus, current value and selection. Supplying `value` or `checked` gives the application control. A native reset uses the field's default. The browser shows a native slider thumb or color swatch until the controller takes over.
- FileDropField reuses the picker. If the visitor chose files before attachment, the control validates them and calls `onPick` in a microtask. It clears the picker so the visitor can choose the same file again. A disabled picker waits for an update that enables it. A reset or teardown before delivery cancels the pending callback.
- DatePicker keeps early edits to the year when the client starts on the same calendar day. A focused year stays editable until blur. The calendar applies a valid year if the visitor already left the field.
- Other mounts build their interactive controls in place of the server fragment. If the focused element still has a matching position and attributes, Kit95 tries to restore focus. The browser needs JavaScript for actions such as choosing a custom Select option or moving through a calendar. Use `mountSelectNative` for a select that works before attachment.
- A replacement discards edits in unmatched fields and newly created child nodes. Read any application state you need before attaching. For example, read the live TokenField query into the app's initial state. Kit95 restores the text selection when the focused field still has the same value. For a native file upload, use a named TextInput with `type: 'file'` and a multipart form.
- Destroying a binding releases its listeners. A matching field keeps the live draft. For a replacement, Kit95 returns the original server fragment to the host.

## Server inputs and output

Use application code to choose the mount, options, tags, styles and callbacks. The renderer runs the mount in a detached element and calls `destroy()` after serialization. Formatters and refs can run during that call. Create fresh child nodes for each render because the mount can move them.

Pass user text as strings. The DOM escapes text and attributes. The renderer rejects inline event attributes, script elements, non-HTML elements and unsupported URL protocols. Use relative or HTTP and HTTPS URLs. Links also accept `mailto:` and `tel:`. Check the destination against the application's own rules before using a URL on the server or in the browser. Keep untrusted HTML out of the options. Put the result in HTML element content, outside scripts and attributes.

Run `pnpm run build` and `pnpm run verify:package` to [render the installed adapters](../scripts/check-server-controls.mjs) in Node. The check parses each result in a second document and exercises attachment, update and teardown.

For a browser check, keep the example directory that `pnpm run verify:package --examples ../kit95-apps` creates. Run `node scripts/check-server-hosts.mjs ../kit95-apps --all-browsers` to check the hosts in Chromium, Firefox and WebKit with client scripts off and on.
