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
`onChange(value, event)`. Checkboxes and radios call `onChange(checked, event)`.
Use `multiline: true` for a textarea and `indeterminate: true` for a mixed
checkbox. A button defaults to `type: 'button'`.
