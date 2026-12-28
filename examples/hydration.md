# Keep a multiline draft through React hydration

A user can edit a server-rendered form while the JavaScript loads. React DOM 19.3.1 can replace those edits with a textarea's nonempty string `defaultValue` during hydration. By the time a ref attaches, the original draft is gone.

For an uncontrolled Kit95 `TextInput`, capture the live text immediately before calling `hydrateRoot`. Restore it once in the form's layout effect. Keep `defaultValue` the same on the server and client so Reset still returns to the original text.

## Render the form

Render `<Notes />` on the server inside `<main id="root">`. Share this component with the browser.

```jsx
import { TextInput } from 'kit95/text-input/react';
import { useLayoutEffect } from 'react';

export function Notes({ restore }) {
  useLayoutEffect(() => {
    restore?.();
  }, [restore]);

  return (
    <form>
      <label htmlFor='notes'>Notes</label>
      <TextInput
        id='notes'
        name='notes'
        multiline
        rows={3}
        defaultValue='Notes'
      />
      <button type='reset'>Reset</button>
    </form>
  );
}
```

## Capture the draft in the browser

The listener keeps the snapshot current while hydration is pending. A successful form reset updates the snapshot too. The layout effect removes both listeners and restores the draft only if the same field still shows its original default. It leaves focus where the user put it.

```jsx
import 'kit95/text-input.css';
import { hydrateRoot } from 'react-dom/client';

import { Notes } from './Notes.jsx';

function captureDraft(root) {
  const field = root.querySelector('textarea[name="notes"]');
  const { defaultValue } = field;
  const events = new AbortController();
  const { signal } = events;
  let draft;
  function save() {
    const { value, selectionStart, selectionEnd, selectionDirection } = field;
    draft = { value, selectionStart, selectionEnd, selectionDirection };
  }
  save();
  field.addEventListener('input', save, { signal });
  field.form.addEventListener(
    'reset',
    event => {
      const afterReset = () => {
        if (!event.defaultPrevented && !signal.aborted) save();
      };
      queueMicrotask(() => {
        if (event.eventPhase) setTimeout(afterReset, 0);
        else afterReset();
      });
    },
    { signal }
  );

  return () => {
    if (signal.aborted) return;
    events.abort();
    if (
      !field.isConnected ||
      field.defaultValue !== defaultValue ||
      field.value !== defaultValue ||
      draft.value === defaultValue
    )
      return;
    field.value = draft.value;
    if (field === document.activeElement)
      field.setSelectionRange(
        draft.selectionStart,
        draft.selectionEnd,
        draft.selectionDirection
      );
  };
}

const root = document.getElementById('root');
const restore = captureDraft(root);
hydrateRoot(root, <Notes restore={restore} />);
```

This example assumes one uncontrolled textarea named `notes` inside a form, present in the initial HTML and hydrated in the same commit as its parent. For a controlled field, initialize your app's state from the live value. For a streamed form, capture and restore within its own hydration boundary.

The [packed hydration check](../scripts/check-hydration.mjs) edits the textarea before React loads, checks focus, selection and the value submitted through `FormData`, then resets it. It also checks that a new edit after hydration resets to the same original default.

```sh
node scripts/check-hydration.mjs ../kit95-apps --all-browsers
```

Use a directory created by `pnpm run verify:package --examples ../kit95-apps`. The default check runs Chrome. Set `CHROMIUM_PATH` to choose another Chromium executable. The flag adds the Playwright builds of Firefox and WebKit.

## Keep color and paper choices

For uncontrolled `ColorInput` and `SelectNative`, pass the same
`defaultValue` on both renders. The controls read the browser's value
when React attaches. ColorInput paints the edited swatch. SelectNative
keeps the selected option even if another option has the same value.
An explicit `value` takes precedence over a pre-load edit.

Browsers allow edits to these two inputs before JavaScript loads, even
with `readOnly`. Once React attaches, `readOnly` keeps the current value
in form submissions and blocks later edits. Reset returns to the
original default unless a listener cancels it. Set `disabled` if users
must not interact with the field before JavaScript loads. A disabled
field is omitted from form submissions.

## Show live previews before hydration

The server markup for ColorInput and Slider carries
`data-kit95-native-preview`. With their stylesheets loaded, the browser
shows the native swatch and range thumb while the page loads. React
switches to the styled previews on hydration. The native range value
provides the accessible value until the slider controller can update
`aria-valuenow`.
