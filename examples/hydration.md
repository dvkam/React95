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

Call `captureTextInputDraft` once for each uncontrolled textarea. It tracks edits while React loads and stops listening when the layout effect runs. The helper restores a draft only if the original field still shows its server default. It leaves focus in place and restores the active field’s selection.

```jsx
import 'kit95/text-input.css';
import { captureTextInputDraft } from 'kit95/text-input/react';
import { hydrateRoot } from 'react-dom/client';

import { Notes } from './Notes.jsx';

const root = document.getElementById('root');
const field = root.querySelector('textarea[name="notes"]');
const restore = captureTextInputDraft(field);
hydrateRoot(root, <Notes restore={restore} />);
```

A successful form reset discards the pending draft. Canceling a reset keeps it. If the form might never hydrate, pass an `AbortSignal` as the second argument and abort it when you discard the form.

For a controlled field, initialize your app's state from the live value. For a streamed form, capture and restore within its own hydration boundary.

The [packed hydration check](../scripts/check-hydration.mjs) edits one textarea and clears another before React loads. It checks focus, backward selection, submitted text and independent form resets before and after a new edit.

```sh
node scripts/check-hydration.mjs ../kit95-apps --all-browsers
```

Use a directory created by `pnpm run verify:package --examples ../kit95-apps`. The default check runs Chrome. Set `CHROMIUM_PATH` to choose another Chromium executable. The flag adds the Playwright builds of Firefox and WebKit.

## Keep checkbox and radio choices

Use `defaultChecked` for an initial choice the user can change while the page loads. The visible mark follows the browser’s checked state before and after hydration. An explicit `checked` value takes precedence at hydration and sets the reset value. For a controlled radio group, set `checked` on every member.

Browsers ignore `readOnly` on these inputs. Once React attaches, `readOnly` prevents clicks and keyboard changes while keeping the choice in form submissions. Use `disabled` if users must not interact with the field before JavaScript loads. Disabled controls do not submit a value.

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

## Keep text and number edits

Pass `defaultValue` to let users edit a field before React attaches.
NumberInput keeps an early draft, including a cleared field or an
incomplete exponent. The custom step buttons stay disabled until React
attaches. They then step from the edited value. Reset returns the field
to its original default.

For a controlled TextInput or NumberInput, React restores `value` on
attachment without calling `onChange`. An empty `value` clears an incomplete
number such as a lone minus sign. To prevent edits while the page
loads, use `readOnly`. The field still submits its value.

## Keep labels inside each app

If two React roots render the same controls on a page, their generated IDs can repeat. Clicking a label in the second app can focus the first app's field. Give each root a distinct `identifierPrefix`. Use the same prefix on the server and in the browser.

```jsx
// Server
const left = renderToString(<Directory />, { identifierPrefix: 'left-' });
const right = renderToString(<Directory />, { identifierPrefix: 'right-' });
```

Place the results inside `<main id="left">` and `<aside id="right">`, then hydrate each root.

```jsx
// Browser
hydrateRoot(document.getElementById('left'), <Directory />, {
  identifierPrefix: 'left-'
});
hydrateRoot(document.getElementById('right'), <Directory />, {
  identifierPrefix: 'right-'
});
```

Each DOM bundle creates its own prefix when it first needs an ID. The prefix stays with a control when its host moves between documents. Each app must still supply distinct IDs for any explicit `id`, `panelId` or Tabs `idPrefix` on the same page. Treat generated IDs as internal.
