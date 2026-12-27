# File selection and transfers

Run the plain HTML example from the Kit95 checkout after installing dependencies.

```sh
pnpm run build
pnpm exec vite examples/transfers
```

Retry `map.png` while the first two files stay complete. Try cancelling during the retry, then drop a PNG and a text file together. The example uses timers and reads only file names, sizes and types. It sends nothing.

[The markup](./index.html), [styles](./style.css) and [event handlers](./main.js) use only Kit95 and browser APIs. Vite resolves the package imports. For a production build, run `pnpm exec vite build examples/transfers`.

## Plain HTML

Start with a visible label, a native file input and a status region. Set `accept` and `multiple` on the input. The same rules apply to drops.

```html
<label for="files">Files to upload</label>
<div id="well">
  <input
    id="files"
    type="file"
    multiple
    accept=".png,.pdf"
    aria-describedby="hint"
  />
  <span id="hint">PNG or PDF, up to 10 MB per file</span>
</div>
<p id="status" role="status" aria-atomic="true"></p>
```

```js
import { attachFileDropField } from 'kit95/file-drop-field/core';
import { createTransferQueue } from 'kit95/transfer-queue/core';

const queue = createTransferQueue();
const files = new Map();
const detach = attachFileDropField(
  document.getElementById('well'),
  document.getElementById('files'),
  () => ({
    maxBytes: 10 * 1024 ** 2,
    existingNames: queue.getSnapshot().map(item => item.name),
    onPick({ accepted, rejected, summary }) {
      const rows = queue.enqueue(accepted);
      rows.forEach((row, i) => files.set(row.id, accepted[i]));
      document.getElementById('status').replaceChildren(summary);
      // Render each rejected file's reason beside its Dismiss button.
    }
  })
);
```

Call `detach()` when the field leaves the page. A callback supplies current options on each pick. Pass an object for fixed options. Use `validateFiles(files, options)` to run the same checks without a DOM. The default duplicate check compares names case-insensitively within the pick and against `existingNames`. Set `allowDuplicates` to accept repeats. Return a reason from `validate(file)` to reject a file after the built-in checks. Always validate again on the server.

The picker clears after a choice so people can choose a corrected file with the same name. The host keeps the original `File` objects. For a native form, put the input inside a multipart form and leave its `name` unset. Append accepted files from **both** paths when the browser builds the form data. Delete entries from `files` when the user removes them.

```js
form.addEventListener('formdata', event => {
  for (const file of files.values()) event.formData.append('files', file);
});
```

A drop never submits the form. CSS provides the appearance. The [example](./main.js) shows how to render progress and actions, preserve focus when a button disappears and update a single status region.

## React

```jsx
import { FileDropField } from 'kit95/file-drop-field';
import { TransferQueue } from 'kit95/transfer-queue';
import { createTransferQueue } from 'kit95/transfer-queue/core';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import 'kit95/themes/original.css';
import 'kit95/file-drop-field.css';
import 'kit95/transfer-queue.css';

export function Transfers({ send }) {
  const [queue] = useState(() => createTransferQueue());
  const files = useRef(new Map());
  const picker = useRef(null);
  const items = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    queue.getSnapshot
  );

  useEffect(() => () => queue.reset(), [queue]);

  async function start(id) {
    const attempt = queue.start(id);
    if (!attempt) return;
    const { signal, report } = attempt;
    try {
      await send(files.current.get(id), { signal, report });
      if (report({ type: 'complete' })) files.current.delete(id);
    } catch {
      report({ type: 'failed', error: 'Could not upload this file.' });
    }
  }

  return (
    <>
      <FileDropField
        ref={picker}
        accept={['.png', '.pdf']}
        maxBytes={10 * 1024 ** 2}
        existingNames={items.map(item => item.name)}
        onPick={({ accepted }) => {
          queue.enqueue(accepted).forEach(({ id }, index) => {
            files.current.set(id, accepted[index]);
            start(id);
          });
        }}
      />
      <TransferQueue
        items={items}
        browseFocusRef={picker}
        onAction={(id, action) => {
          if (action === 'retry') start(id);
          if (action === 'cancel') queue.cancel(id);
          if (action === 'remove') {
            queue.remove(id);
            files.current.delete(id);
          }
        }}
      />
    </>
  );
}
```

The app supplies `send(file, { signal, report })`. Stop work when the signal aborts. Call `report({ type: 'progress', sent, total })` with byte counts, then `report({ type: 'processing' })` while the server verifies the file. Resolve only on confirmation and reject on failure. For unknown totals use `queue.start(id, { unknownTotal: true })` and omit `total` until it becomes available.

- `start` returns an attempt for a queued or failed row and `null` otherwise. Retry keeps the row ID and increments its attempt ID. Capture that attempt's `report` in your callbacks. It returns `false` for stale events, including late failures after a retry.
- `cancel` aborts a sending attempt and leaves a retryable row. During verification the default queue hides Cancel. `remove` and `reset` abort active work, including verification. Store the queue outside the view to retain transfers when a window closes.
- `TransferQueue` also accepts your own immutable rows with stable IDs. Set `supportsPause` only if your host implements both Pause and Resume. A complete row with a `destinationLabel` offers Open. Your `onAction` handler owns navigation.
- By default the picker lists dismissible rejections and announces the selection summary. The queue groups simultaneous outcomes and skips byte announcements. To use one shared status region, pass `announceInternally={false}` to both and announce outcomes in your host. See the [interactive story](../../src/TransferQueue/TransferQueue.stories.tsx) and [playground](../../playground/src/components/TransferDesk.tsx).
- The standalone imports above work without styled-components. For a styled-components `ThemeProvider`, import both controls from `kit95` instead and omit the CSS imports. The status text and meter use theme tokens. Override `--kit95-transfer-ink`, `--kit95-transfer-shell-ink`, `--kit95-transfer-selection`, `--kit95-transfer-selection-ink`, `--kit95-transfer-fill` and `--kit95-transfer-error` to adjust contrast for a custom palette.
