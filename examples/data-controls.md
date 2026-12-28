# Files, tables and trees

These examples use plain JavaScript. Put the hosts inside a themed container and import `kit95/themes/original.css` once. The [adapter guide](controls.md#choose-an-adapter) covers Vue, Angular, Solid and Svelte.

```html
<section data-kit95-theme="original">
  <div id="picker"></div>
  <div id="queue"></div>
  <div id="files"></div>
  <div id="folders"></div>
</section>
```

## Pick files and remove them from a queue

This example keeps the files in memory. Choose a PDF, then try the same file again to see the rejection message. Removing the last file returns focus to Browse files.

```js
import 'kit95/file-drop-field.css';
import 'kit95/transfer-queue.css';
import { mountFileDropField } from 'kit95/file-drop-field/dom';
import { createTransferQueue } from 'kit95/transfer-queue/core';
import { mountTransferQueue } from 'kit95/transfer-queue/dom';

const queue = createTransferQueue();
const files = new Map();
const browseFocusRef = { current: null };
const pickerOptions = {
  ref: browseFocusRef,
  accept: ['.pdf'],
  maxBytes: 5 * 1024 ** 2,
  onPick({ accepted }) {
    const added = queue.enqueue(accepted);
    added.forEach((item, index) => files.set(item.id, accepted[index]));
  }
};
const picker = mountFileDropField(
  document.getElementById('picker'),
  pickerOptions
);
const queueOptions = {
  browseFocusRef,
  onAction(id, action) {
    if (action === 'remove') {
      files.delete(id);
      queue.remove(id);
    }
  }
};
const list = mountTransferQueue(document.getElementById('queue'), queueOptions);
const unsubscribe = queue.subscribe(() => {
  const items = queue.getSnapshot();
  list.update({ ...queueOptions, items });
  picker.update({
    ...pickerOptions,
    existingNames: items.map(item => item.name)
  });
});

function dispose() {
  unsubscribe();
  list.destroy();
  picker.destroy();
  files.clear();
}
```

The picker sets `browseFocusRef.current` to its file input and clears the ref on teardown. The queue reads it when the last action disappears. If the picker is disabled or absent, the list takes focus. You can also pass `browseFocus: picker.input` when you keep the same input mounted.

The picker clears its native input after each choice so the user can pick the same file again. Read the files in `onPick`. A form reset clears local rejections. To manage errors in your app, pass `rejections` and remove an entry by ID in `onDismissRejection`.

Your app starts uploads and reports progress through the [transfer queue](transfers). The queue groups completion and failure announcements. Set `announceInternally: false` on either control if your app already announces those events.

## Sort files

Supply a unique key for each column. The table reports the next sort direction. The app supplies rows in that order, so you can also sort on a server.

```js
import 'kit95/table.css';
import { mountTable } from 'kit95/table/dom';

const options = {
  ariaLabel: 'Files',
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'size', label: 'Bytes' }
  ],
  rows: [
    { name: 'Proof.pdf', size: 8192 },
    { name: 'Cover.pdf', size: 16384 }
  ],
  emptyText: 'No files',
  onSort(sort) {
    const sign = sort.direction === 'asc' ? 1 : -1;
    const rows = options.rows.toSorted(
      (a, b) =>
        sign *
        (sort.column === 'size'
          ? a.size - b.size
          : a.name.localeCompare(b.name))
    );
    table.update({ ...options, rows, sort });
  }
};
const table = mountTable(document.getElementById('files'), options);
```

Use `sortable: false` for a plain heading. A column can supply its own `onSort` handler. A DOM node in `label` replaces the sort button by default, so a custom control stays usable. For a heading with an icon and text, pass `sortable: true` to put both inside the sort button.

## Style cells and span columns

A cell accepts text, a number, `null` or a DOM node. Give each interactive cell its own node and reuse it across updates to keep edits. To style a cell or span columns, pass an object with `children`. Omit values for the positions that `colSpan` or `rowSpan` covers.

```js
import 'kit95/themes/matrix.css';

table.update({
  caption: 'Documents',
  columns: options.columns,
  bodyProps: { 'data-kit95-theme': 'matrix' },
  rowProps: (_, index) => ({ 'data-position': index }),
  rows: [
    { name: { children: 'Ready to print', colSpan: 2 } },
    {
      name: 'Proof.pdf',
      size: {
        children: 8192,
        style: { textAlign: 'end', fontVariantNumeric: 'tabular-nums' }
      }
    }
  ]
});
```

The table, its columns and its cells accept `className`, `style`, `ref` and native events such as `onClick`. Use `headProps`, `headerRowProps`, `bodyProps` and `rowProps` to set the same options on each table section and row.

## Browse folders

Give each folder a unique ID. Arrow keys move focus and open or close branches. Enter and Space select the focused item. Type a few letters to find a visible item.

```js
import 'kit95/tree-view.css';
import { mountTreeView } from 'kit95/tree-view/dom';

const folders = mountTreeView(document.getElementById('folders'), {
  ariaLabel: 'Folders',
  defaultExpanded: ['docs'],
  tree: [
    {
      id: 'docs',
      label: 'Documents',
      items: [{ id: 'proofs', label: 'Proofs' }]
    },
    { id: 'pictures', label: 'Pictures' }
  ]
});
```

TypeScript accepts string and numeric IDs by default. For object IDs, use `TreeViewOptions<Folder>` with your own `Folder` type. Keep each object reference stable between updates. The tree uses the same reference for selection and expansion. An `icon` can contain text or a DOM node such as an SVG.

To control selection or expansion, pass `selected` or `expanded`. Apply changes from `onNodeSelect(event, id)` and `onNodeToggle(event, ids)` with `folders.update(options)`. When the page closes, call `folders.destroy()`, `table.destroy()` and `dispose()` for the examples you mounted.

## Measure large tables and trees

Keep the directory from an earlier `pnpm run verify:package --examples ../kit95-apps`. Build the current checkout and compare the two builds in Chromium.

```sh
pnpm run build
node scripts/measure-data-controls.mjs ../kit95-apps .
```

The [benchmark](../scripts/measure-data-controls.mjs) alternates which build runs first. It mounts a five-column table and a tree with all rows visible. Each build gets eight mounts, 80 edits and 160 arrow presses per size. The checks verify that editing a status cell preserves the selection in a nearby input and that renaming a tree item preserves focus. The arrow checks move focus down one row and back.

These times include synchronous layout. Each number is the median of three runs of the script on Linux with Chromium 156. The first build uses the controls from commit `44cfcf3`. The second skips unchanged plain cells and reuses the visible tree rows for focus management. Times vary with machine load.

| Operation          | 1,000 before | 1,000 after | 5,000 before | 5,000 after |
| ------------------ | -----------: | ----------: | -----------: | ----------: |
| Mount table        |     46.15 ms |    39.65 ms |    294.45 ms |    239.4 ms |
| Edit one cell      |         4 ms |     2.05 ms |      29.9 ms |    14.65 ms |
| Mount tree         |     33.45 ms |       31 ms |    199.65 ms |   157.25 ms |
| Rename one item    |       2.5 ms |      0.8 ms |      16.2 ms |     5.85 ms |
| Move focus one row |       1.4 ms |      0.7 ms |       7.4 ms |      3.9 ms |

The script also reports the time spent in each update call before it reads the layout. With 5,000 rows, the table call fell from 14.95 ms to 1.1 ms and the tree call fell from 12.2 ms to 2.15 ms.
