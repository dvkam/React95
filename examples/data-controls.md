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
const pickerOptions = {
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
  browseFocus: picker.input,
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

Use `sortable: false` for a plain heading. A cell accepts text, a number, `null` or a DOM element. Give each interactive cell its own element and reuse it across updates to keep edits.

## Browse folders

Use unique string or numeric IDs. Arrow keys move focus and open or close branches. Enter and Space select the focused item. Type a few letters to find a visible item.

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

To control selection or expansion, pass `selected` or `expanded`. Apply changes from `onNodeSelect(event, id)` and `onNodeToggle(event, ids)` with `folders.update(options)`. When the page closes, call `folders.destroy()`, `table.destroy()` and `dispose()` for the examples you mounted.
