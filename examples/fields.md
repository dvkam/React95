# Native form controls

Import each control's CSS once. The DOM entry takes a host and an options
object. Each update replaces the options, so include the callbacks you want to
keep. Destroy removes the control and its listeners and leaves the host intact.

```ts
import 'kit95/text-input.css';
import 'kit95/checkbox.css';
import 'kit95/radio.css';
import 'kit95/button.css';
import 'kit95/anchor.css';
import { mountAnchor } from 'kit95/anchor/dom';
import { mountButton } from 'kit95/button/dom';
import { mountCheckbox } from 'kit95/checkbox/dom';
import { mountRadio } from 'kit95/radio/dom';
import { mountTextInput } from 'kit95/text-input/dom';

const form = document.createElement('form');
document.body.append(form);
const save = { type: 'submit', children: 'Save' } as const;
const button = mountButton(form, { ...save, disabled: true });
const title = mountTextInput(form, {
  name: 'title',
  ariaLabel: 'Title',
  required: true,
  onInput(value) {
    button.update({ ...save, disabled: !value.trim() });
  }
});
const publish = mountCheckbox(form, { name: 'publish', label: 'Publish' });
const brief = mountRadio(form, {
  name: 'format',
  label: 'Brief',
  value: 'brief',
  defaultChecked: true
});
const full = mountRadio(form, { name: 'format', label: 'Full', value: 'full' });
const help = mountAnchor(form, { href: '#help', children: 'Help' });

function dispose() {
  for (const control of [title, publish, brief, full, help, button]) {
    control.destroy();
  }
  form.remove();
}
```

Use `defaultValue` or `defaultChecked` for native editing and reset. With
`value` or `checked`, call `update` with the accepted value on change.
Text inputs report drafts through `onInput(value, event)` and commits through
`onChange(value, event)`.
Use `multiline: true` for a textarea and `indeterminate: true` for a mixed
checkbox. A button defaults to `type: 'button'`.

## Mount fields before inserting the form

You can build a form in a document fragment or append a detached host to a
form in the same document. A reset restores the defaults for uncontrolled
Checkbox, ColorInput, Select, SelectNative and Slider fields. It clears
local FileDropField feedback and updates drafts saved by React's
`captureTextInputDraft`. The native adapters also restore Radio marks.

For a form in a shadow tree, mount its fields inside that shadow root.
A reset stays inside the tree. Call `event.preventDefault()` in the
form's reset handler to keep the current edits.

## Read checkbox and radio events

In DOM, Vue, Solid, Angular and Svelte, the browser sends a click, then
`input` and `change`. The adapters call `onInput(checked, event)` and
`onChange(checked, event)` in that order. Both receive a boolean. Choosing
a new radio reports the checked radio. It leaves the old one silent.

In React, read `event.currentTarget.checked` in `onChange(event)`. A checkbox
or a controlled radio reports the proposed value during the click. Update
`checked` in that handler to accept the change. A later `onInput` event may
already reflect the accepted value. For a rejected radio change, some
browsers omit the input event.

An uncontrolled React radio waits for the browser to confirm selection.
It calls `onChange` and then `onInput` with the same React event. Its
`type` is `input`. Calling `preventDefault()` at this point cannot undo the
selection.

To cancel an edit in any adapter, call `event.preventDefault()` in the
field's `onClick`. A canceled click and a form reset leave the field's
input and change callbacks silent. A disabled fieldset blocks edits except
inside its first legend.

In React, listen on the radio itself for confirmed edits to an uncontrolled
group. A form's React `onChange` can still report a canceled click or miss
the next edit. React generates that event before the browser finishes the
click.

## Save text when the browser commits it

For DOM, Vue, Solid, Angular and Svelte, pass `onChange(value, event)` in
the field options. The browser sends a native `change` event when the
user leaves an edited text field or presses Enter in a single line.
Enter inserts a newline in a textarea. Reset sends no `change` event.

React calls `onChange` as the user types. Use it to update a controlled
value on each edit. To save on the native `change` event, attach a
listener with a React 19 callback ref. React runs the cleanup when the
field or callback changes and when the component unmounts.

```jsx
import { TextInput } from 'kit95/text-input/react';

function Title({ save }) {
  function listen(field) {
    const commit = () => save(field.value);
    field.addEventListener('change', commit);
    return () => field.removeEventListener('change', commit);
  }

  return <TextInput name='title' aria-label='Title' ref={listen} />;
}
```

## Validate a field and save a draft

The DOM, Vue, Solid, Angular and Svelte adapters accept the same field
options. The browser checks `min`, `max` and `step` on a numeric input.
Use `formNoValidate` on a draft button to let the user save an incomplete
form. Other submit buttons still trigger validation.

```ts
const copies = {
  current: null as HTMLInputElement | HTMLTextAreaElement | null
};
const count = mountTextInput(form, {
  ref: copies,
  ariaLabel: 'Copies',
  type: 'number',
  name: 'copies',
  required: true,
  min: 1,
  max: 99,
  step: 1
});
const draft = mountButton(form, {
  type: 'submit',
  children: 'Save draft',
  formAction: '/draft',
  formMethod: 'post',
  formNoValidate: true
});

copies.current?.reportValidity();
```

Pass a callback or an object with a `current` property to `ref`. It points
to the native field inside the styled frame. Switching `multiline` replaces
the field and keeps the draft, focus and text selection. A callback receives
`null` before it receives the replacement and when the control is destroyed.

For a controlled radio group, set `checked` on every option. Update the group
when the user makes a choice. If you decline the change, the form keeps its
previous selection. For a download link, both Anchor and Button with
`as: 'a'` accept `download`, `hrefLang` and `referrerPolicy`.

## Render fields on the server

Import the renderers from `kit95/fields/server`. Each returns an HTML string you can include in a server response. They run in Node without a browser or framework. Load the same theme and field styles as in the browser examples.

```js
import {
  renderAnchor,
  renderButton,
  renderCheckbox,
  renderRadio,
  renderTextInput
} from 'kit95/fields/server';

const notes = renderTextInput({
  name: 'notes',
  multiline: true,
  defaultValue: 'Saved'
});
const publish = renderCheckbox({ name: 'publish', label: 'Publish' });
const brief = renderRadio({ name: 'format', value: 'brief', label: 'Brief' });
const save = renderButton({ type: 'submit', children: 'Save' });
const help = renderAnchor({ href: '#instructions', children: 'Help' });

const form = `<form id="settings">
  <div id="notes">${notes}</div>
  <div id="publish">${publish}</div>
  <div id="brief">${brief}</div>
  <div id="save">${save}</div>
  <div id="help">${help}</div>
</form>`;
```

The renderers escape labels, text and attribute values. Use plain strings or numbers for content and `className` for styling. Links accept relative URLs, HTTP, HTTPS, mailto and tel. Other schemes throw a `TypeError`. Supply callbacks, refs and inline styles on the client. A file input always starts without a file.

The client code below works with this form or the hand-written HTML in the next section.

### Render a list, color picker and slider

```js
import {
  renderColorInput,
  renderSelectNative,
  renderSlider
} from 'kit95/fields/server';

const format = renderSelectNative({
  name: 'paper',
  ariaLabel: 'Paper size',
  options: [{ value: 'A4' }, { value: 'Letter' }],
  defaultValue: 'Letter',
  width: 180
});
const color = renderColorInput({
  name: 'ink',
  ariaLabel: 'Ink color',
  defaultValue: '#008080'
});
const density = renderSlider({
  name: 'density',
  ariaLabel: 'Ink density',
  min: 0,
  max: 100,
  step: 10,
  defaultValue: 40,
  size: 220
});
```

Wrap each result in its own host inside the form. The browser submits the native values even when JavaScript stays off. Use string values for select options, a six-digit hex color for the swatch and pixel counts for `width` and `size`. Invalid colors throw a `TypeError`. A dropdown uses the first matching option and falls back to the first enabled option. A single list with `size` greater than one starts empty if you omit the value and default. [Use a multiple list](pickers.md#choose-several-options) to submit several values under the same name.

Until activation, the browser draws the live swatch and slider thumb. The native range accepts any value between its endpoints. Activation adds the Windows 95 styling, snapping to steps or marks, and select locking for `readOnly`. Pass custom slider value text through the client options and update it when the value changes. Removing the adapter restores the native previews.

### Render a date field

Put the returned HTML inside a form. Load `kit95/date-field.css` for the styled field. The browser handles date entry, validation, reset and submission even when scripts stay off.

```js
import { renderDatePicker } from 'kit95/fields/server';

const printDate = renderDatePicker({
  label: 'Print date',
  name: 'date',
  defaultValue: '2024-02-29',
  min: '2024-01-01',
  max: '2024-12-31',
  required: true
});
```

To add a **Calendar…** button, load the full stylesheet and attach the calendar in the browser.

```js
import { enhanceDatePicker } from 'kit95/date-picker/dom';

import 'kit95/date-picker.css';

const field = document.querySelector('.kit95-date-field');
const calendar = enhanceDatePicker(field);
```

The calendar opens on the current input value, including any edits made while scripts loaded. **OK** checks the native `min`, `max` and `step` rules before writing a date. A changed value fires `input` and then `change`. **Cancel** and Escape keep the previous value. The button stays disabled for a disabled or read-only input. Call `calendar.destroy()` to remove the calendar and keep the field.

For a full calendar rendered on the server, use `DatePickerWithNativeMonth` in React or `mountDatePickerWithNativeMonth` with `renderControl` and the matching adapter. Pass the same starting date on the server and client. The calendar reads month and year edits made before activation together so February uses the right leap year.

### Render a number field

```js
import { renderNumberInput } from 'kit95/fields/server';

const copies = renderNumberInput({
  name: 'copies',
  ariaLabel: 'Copies',
  min: 1,
  max: 99,
  step: 1,
  defaultValue: 2,
  incrementLabel: 'Add a copy',
  decrementLabel: 'Remove a copy'
});
```

The native number field accepts typed edits and participates in form validation, submission and reset before activation. The step buttons stay disabled until the adapter attaches. They return to that state on teardown. Setting `step` to `'any'` allows fractional input and disables the step buttons. A read-only field still submits its value. A disabled field does not.

## Keep edits made before JavaScript loads

Set `hydrate: true` on the first mount to reuse a server-rendered control.
Each example below has a host and one direct child. Keep the classes, tags
and order shown. You can attach callbacks without repeating the server's
link destinations, form actions, field constraints or accessible names.
Explicit options override the original markup. Omit an option on a later
update to use its original value again.

```html
<form id="settings">
  <div id="notes">
    <div class="kit95-text-input kit95-scrollview" data-variant="default">
      <textarea class="kit95-text-input__field" name="notes" data-multiline>
Saved</textarea>
    </div>
  </div>
  <div id="publish">
    <label class="kit95-checkbox" data-variant="default">
      <input class="kit95-checkbox__input" type="checkbox" name="publish" />
      <span class="kit95-checkbox__box" role="presentation"></span>
      <span class="kit95-checkbox__label">Publish</span>
    </label>
  </div>
  <div id="brief">
    <label class="kit95-switch kit95-radio" data-variant="default">
      <input
        class="kit95-switch__input"
        type="radio"
        name="format"
        value="brief"
      />
      <span class="kit95-radio__box" role="presentation"></span>
      <span class="kit95-switch__label">Brief</span>
    </label>
  </div>
  <div id="save">
    <button
      class="kit95-button"
      type="submit"
      data-size="md"
      data-variant="default"
    >
      Save
    </button>
  </div>
  <div id="help">
    <a class="kit95-anchor" href="#instructions">Help</a>
  </div>
</form>
```

```ts
const host = (id: string) => document.getElementById(id)!;
const notes = mountTextInput(host('notes'), {
  hydrate: true,
  name: 'notes',
  multiline: true,
  defaultValue: 'Saved',
  onInput(value) {
    console.log(value);
  }
});
mountCheckbox(host('publish'), {
  hydrate: true,
  name: 'publish',
  label: 'Publish'
});
mountRadio(host('brief'), {
  hydrate: true,
  name: 'format',
  label: 'Brief',
  value: 'brief'
});
mountButton(host('save'), { hydrate: true, type: 'submit', children: 'Save' });
mountAnchor(host('help'), {
  hydrate: true,
  href: '#instructions',
  children: 'Help'
});
```

A single-line TextInput uses `<input class="kit95-text-input__field" type="text" name="notes">`
inside the same wrapper. The adapter recognizes an existing textarea or
input type when omitted. A flat TextInput omits `kit95-scrollview`.

Use `as` for a nonstandard button or anchor tag. With several controls in
one host, pass a matching `id` or the field's `name`, `form` and choice
`value` to identify it. Otherwise the adapter takes the first matching
control that has no active binding.

If two scripts bundle Kit95 separately, both DOM adapters check the same
symbol on the control's root element. Destroying a binding frees the
element for reuse. A clone can take its own binding immediately.
Use separate hosts if a script uses an older Kit95 without this check
or the root cannot accept new properties before the first mount.

A user can select a file, change a radio button or edit the notes while
the script loads. Uncontrolled fields keep those edits, focus and selection.
Reset restores the original defaults. For controlled fields, read the live
value or checked state before passing `value` or `checked`.

For a TextInput with `type: 'number'`, a lone minus sign reads as an empty
string with `validity.badInput` set. Passing `value: ''` at hydration clears
that invalid draft so an optional field can submit.

If no matching control is available, the adapter creates one and leaves
other children in place. Destroying a reused control restores its original
markup and handlers. The field stays in the form with its current draft.
Destroying a control created by the adapter removes it.

Solid directives, Svelte attachments and Angular connections accept the
same option on hosts containing this markup. [Vue SelectNative](pickers.md#render-a-vue-select-on-the-server)
can render its own server markup on Node. For other Vue hosts, put the
static markup in the component's default slot. After mount, update the
control through its options. Vue reapplies the slot's input value during
hydration. The adapter saves any draft, selection and files before that
step and restores them before applying controlled options. For file
inputs, omit the `value` binding.

```vue
<TextInput
  :options="{
    hydrate: true,
    name: 'notes',
    multiline: true,
    defaultValue: 'Saved'
  }"
>
  <div class="kit95-text-input kit95-scrollview" data-variant="default">
    <textarea class="kit95-text-input__field" name="notes" data-multiline>Saved</textarea>
  </div>
</TextInput>
```

## Keep a numeric draft

Render the styled NumberInput inside a host, then attach the DOM adapter
with `hydrate: true`. The host needs a direct `div.kit95-number-input`
child, or a matching `as` tag. The adapter looks for the number input in
`.kit95-number-input__field` and both spinner buttons in
`.kit95-number-input__buttons`. The buttons need their original icons,
`type="button"` and the `increment` and `decrement` values of
`data-number-input-action`. A missing or mismatched field stays in place
and the adapter appends a new control.

```js
import 'kit95/number-input.css';
import { mountNumberInput } from 'kit95/number-input/dom';

const amount = mountNumberInput(document.getElementById('amount-host'), {
  hydrate: true,
  onChange(value) {
    console.log(value);
  }
});
```

With only callbacks, the DOM adapter reads the name, external form,
constraints, labels, disabled and read-only state from the field.
Angular's `connectNumberInput`, Solid's `createNumberInputRef` and
Svelte's `attachNumberInput` accept the same options. The adapter keeps
cleared fields and incomplete numbers such as `1e` while the user is
typing. A form reset restores the server value. An explicit `value`
overrides the draft.

Vue's NumberInput renders its own markup. Use matching props on the
server and client and pass `hydrate` directly to the component. Use
`inputRef` to access the field. Omit `modelValue` and `value` to keep
edits made before mount.

```vue
<NumberInput hydrate name="copies" :default-value="2" :min="1" />
```

## Verify the form

The [browser check](../scripts/check-enhancement.mjs) edits fields before
loading each adapter. It checks the output of `kit95/fields/server` in all
five browser adapters, plus Vue and React server rendering. Run it against the installed example apps.

```sh
node scripts/check-enhancement.mjs ../kit95-apps --all-browsers
```
