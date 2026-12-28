# Pickers and menus

Put `<form id="print" data-kit95-theme="original"></form>` on the page. These examples add three form fields, a calendar, a menu and a tooltip. The browser submits the paper, copies and ink values. The calendar calls your app when the user clicks OK.

```js
import 'kit95/themes/original.css';
import 'kit95/select.css';
import 'kit95/slider.css';
import 'kit95/color-input.css';
import 'kit95/date-picker.css';
import 'kit95/menu-list.css';
import 'kit95/tooltip.css';
import { mountColorInput } from 'kit95/color-input/dom';
import { mountDatePicker } from 'kit95/date-picker/dom';
import { mountMenuList } from 'kit95/menu-list/dom';
import { mountSelect } from 'kit95/select/dom';
import { mountSlider } from 'kit95/slider/dom';
import { mountTooltip } from 'kit95/tooltip/dom';

const form = document.getElementById('print');
function row(label) {
  const host = document.createElement('div');
  host.append(label + ' ');
  form.append(host);
  return host;
}

const paper = mountSelect(row('Paper'), {
  ariaLabel: 'Paper',
  role: 'combobox',
  name: 'paper',
  defaultValue: 'a4',
  options: [
    { value: 'a4', label: 'A4' },
    { value: 'letter', label: 'Letter' }
  ]
});
const copies = mountSlider(row('Copies'), {
  ariaLabel: 'Copies',
  name: 'copies',
  min: 1,
  max: 5,
  size: 180,
  marks: true,
  defaultValue: 2
});
const ink = mountColorInput(row('Ink'), {
  ariaLabel: 'Ink',
  name: 'ink',
  defaultValue: '#008080'
});
const delivery = row('Delivery');
const calendar = mountDatePicker(row(''), {
  date: '2024-01-31',
  onAccept(date) {
    delivery.textContent = 'Delivery ' + date;
  }
});
const menu = mountMenuList(row(''), {
  ariaLabel: 'Print settings',
  items: [
    { id: 'reset', label: 'Reset fields' },
    { id: 'print', label: 'Print' }
  ],
  onSelect(id) {
    if (id === 'reset') form.reset();
    if (id === 'print') window.print();
  }
});
const help = mountTooltip(row(''), {
  trigger: 'Paper sizes',
  text: 'A4 measures 210 × 297 mm.',
  enterDelay: 300
});

function dispose() {
  for (const control of [paper, copies, ink, calendar, menu, help]) {
    control.destroy();
  }
}
```

Call `update(options)` with a complete options object. Call `dispose()` when removing the form.

## Field values

Select, Slider and ColorInput keep their live values across updates. A reset restores the latest `defaultValue`. Use `form` with a form ID for an external field. Give each field an accessible name with `ariaLabel` or `ariaLabelledBy`.

To control a field, pass `value` and update it from your callback. Select supplies the chosen option. Slider supplies a number on each change and calls `onChangeCommitted` at the end of a drag or keyboard step. ColorInput supplies the color string on `onInput` for previews and on `onChange` for commits.

## Choose a select

Use SelectNative when you want the browser's option picker or native form validation. It shares the Select stylesheet and accepts string values. The browser keeps the edited option when you reorder the list. For a single choice, reset selects the first match.

```ts
import { mountSelectNative } from 'kit95/select/dom';

const size = { current: null as HTMLSelectElement | null };
const field = mountSelectNative(document.getElementById('print')!, {
  name: 'size',
  ariaLabel: 'Size',
  required: true,
  ref: size,
  options: [
    { value: '', label: 'Choose a size' },
    { value: 'a4', label: 'A4' },
    { value: 'letter', label: 'Letter' }
  ]
});
```

| Adapter | Export                | Import path            |
| ------- | --------------------- | ---------------------- |
| DOM     | `mountSelectNative`   | `kit95/select/dom`     |
| React   | `SelectNative`        | `kit95/select/react`   |
| Vue     | `SelectNative`        | `kit95/select/vue`     |
| Solid   | `createSelectNative`  | `kit95/select/solid`   |
| Svelte  | `attachSelectNative`  | `kit95/select/svelte`  |
| Angular | `connectSelectNative` | `kit95/select/angular` |

## Choose several options

[Generate a form](native-select.mjs) with the server renderer. Run these commands at the repository root and open `paper.html`. The file includes the styles and needs no JavaScript. Apply submits one `paper` entry for each selected option. Reset restores A4 and Letter.

```sh
pnpm run build
node examples/native-select.mjs > paper.html
```

Set `multiple: true` to use arrays of strings for `defaultValue` and `value`. Omit both to start with an empty selection. Set `size` to show a fixed number of rows. A group has a `label` and an `options` list. Set `disabled` on a group or an option to exclude it from editing and submission.

```ts
import { mountSelectNative } from 'kit95/select/dom';

const paper = mountSelectNative(document.getElementById('print')!, {
  name: 'paper',
  ariaLabel: 'Paper sizes',
  multiple: true,
  size: 5,
  required: true,
  defaultValue: ['A4', 'Letter'],
  options: [
    { label: 'ISO', options: [{ value: 'A4' }, { value: 'A5' }] },
    { value: 'Letter' },
    { value: 'Legal', disabled: true }
  ],
  onChange(options) {
    console.log(options.map(option => option.value));
  }
});
```

The browser adapters call `onInput(selection, event)` and `onChange(selection, event)`. A single selection is one option. A multiple selection is an array of selected options in document order. Clearing the list reports `[]`. React keeps its native `onInput(event)` and passes `{ fromEvent }` as the second argument of `onChange`.

Use `new FormData(form).getAll('paper')` to read the submitted strings. The browser omits disabled options even when they appear in `selectedOptions`. A controlled value or reset default selects every option with a matching value in a multiple list. Give each option a unique value to control it independently.

## Use the custom menu

Use Select for a Windows 95 menu. Pass `open` to decide when the menu appears. The control calls `onOpen(event)` or `onClose(event)` to request a change. Update `open` to accept the request. Omit it to let the control manage the menu. If the parent keeps the menu open after Enter, the highlight stays on the chosen row. A form reset closes an uncontrolled menu. A controlled menu that stays open moves its highlight to the restored value.

A disabled fieldset blocks the custom menu except in its first legend. If your app inserts another legend before it, Select closes the menu and leaves the Tab order. Mount the field inside its fieldset, or insert a detached host before the next microtask. Select watches its enclosing fieldsets for changes.

Give a labeled Select the `combobox` role to expose its name and current value separately. The example above has the name “Paper” and the value “A4”. In React, use `<Select role="combobox" aria-label="Paper" options={sizes} />`. DatePicker gives its month the name “Month” in the same way. An existing visible label can also supply the name through `aria-labelledby`.

With `role="combobox"`, focus stays on the trigger. Press Enter or Space to open the list. Arrow keys, Home, End and typing move the highlight. Enter and Space accept a choice. Tab accepts the choice and moves to the next control. Escape cancels. Omitting `role` keeps the default button behavior, which moves focus into the menu.

The custom menu calls `onChange(option, event)` in the browser adapters. A SelectNative ref points to the `<select>`. A Select ref exposes the submitted input as `node`, its current string `value` and a `focus()` method for the trigger. Pass `inputProps` to set attributes on the submitted input. The `as` option changes the trigger element. The frame keeps `className`, `style` and `width`.

### Format the options and the selected value

A custom Select accepts string and number values. The callback receives the original value. The form submits its string representation. Use a unique value for each row.

```ts
import { mountSelect, type SelectOptions } from 'kit95/select/dom';

const quality: SelectOptions<number> = {
  role: 'combobox',
  ariaLabel: 'Print quality',
  name: 'dpi',
  options: [
    { value: 150, label: 'Draft (150 dpi)' },
    { value: 300, label: 'Normal (300 dpi)' },
    { value: 600, label: 'Fine (600 dpi) unavailable', disabled: true }
  ],
  formatOption(option) {
    const row = document.createElement('span');
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '▧ ';
    row.append(icon, option.label ?? String(option.value));
    return row;
  },
  formatDisplay: option => option.value + ' dpi',
  onChange(option) {
    console.log(option.value.toFixed());
  }
};

mountSelect(document.getElementById('print')!, quality);
```

`formatOption` draws each menu row. `formatDisplay` draws the selected value. Return text, a number or a separate DOM node for each position. In React, return JSX. Keep controls and links out of the option.

Put the entire visible name of each option in `label`, including units or availability. A formatted option uses this text for its accessible name and keyboard search. Without a label it uses the value. The formatter can style this text and add decorative icons with `aria-hidden="true"`.

Let formatted labels inherit the text color. Use `currentColor` for the icons. When a user turns on forced colors, the active row uses the system highlight and text colors.

Without a value or default, Select starts on the first enabled option. Pointer, arrow keys and typeahead skip disabled options. An explicit `value` or `defaultValue` still displays and submits that value. Use SelectNative when disabled options must be absent from the submitted form.

If no options are available at mount, loading them later highlights the first enabled row in an open menu. The field stays empty until the user chooses a row or the form resets.

Call `preventDefault()` in the trigger's `onMouseDown` or `onKeyDown` handler to cancel the menu action.

## Reach a field by ref

Pass a callback or an object with a `current` property. A ColorInput ref points to the native color input. A Slider ref points to its wrapper. A DatePicker ref points to the calendar window. Each control clears the previous ref on replacement or removal.

```ts
import { mountColorInput } from 'kit95/color-input/dom';

const ink = { current: null as HTMLInputElement | null };
mountColorInput(document.getElementById('palette')!, {
  name: 'ink',
  ariaLabel: 'Ink',
  defaultValue: '#008080',
  ref: ink,
  onInput: color => {
    document.body.style.color = color;
  }
});
ink.current?.focus();
```

ColorInput now puts `className` and `style` on the input, like React. To style the outer button, target `.kit95-color-input` inside your host. Set `readOnly` to keep the value in form submissions while blocking edits.

The native Slider adapters put `id`, `tabIndex`, the accessible name and `aria-valuetext` on the range input. The wrapper receives `as`, `className` and `style`. Changing the wrapper tag preserves focus and the edited value.

In React, `id` and the ref identify the Slider wrapper. Give the range an accessible name with `aria-label` or `aria-labelledby`. Use `form` on Slider to associate the range with an external form. A reset on that form restores the range value and thumb without firing a callback.

In every adapter, calling `event.preventDefault()` in `onKeyDown` cancels a slider step before `onChange` or `onChangeCommitted` runs. Both callbacks report the proposed value. When a controlled parent declines an edit, the range keeps the previous value for submission.

React ColorInput uses React's `onChange(event)` convention. Read `event.currentTarget.value` in the handler. With the native adapters, use `onInput(value, event)` for a preview and `onChange(value, event)` for the committed color.

## Menu items and tooltips

Use a stable ID for each item. A label can contain a string, a number, a DOM node or a list of these. For example, this menu opens a link and calls a print command.

```ts
import { mountMenuList } from 'kit95/menu-list/dom';

mountMenuList(document.getElementById('commands')!, {
  ariaLabel: 'File',
  inline: true,
  items: [
    { id: 'help', as: 'a', label: 'Help', href: '#help' },
    { id: 'print', as: 'button', label: 'Print', onClick: () => window.print() }
  ]
});
```

By default, MenuList has the `menu` role. Use `inline: true` for horizontal navigation or set `role` and `aria-orientation` explicitly. Call `event.preventDefault()` in an item's `onClick` to skip `onSelect`. To manage focus yourself, set `manageFocus: false` and assign each item's `tabIndex`.

If a focused menu loses all its enabled items, the menu itself keeps focus. When the items return, the first enabled item gets focus unless the user has moved elsewhere. Calling `item.blur()` and removing the item in the same task also triggers focus recovery. To move focus out of the menu, focus the next control before removing the item.

Typing starts a new search after the menu empties. During text composition the menu leaves arrow keys and Enter to the input method.

To supply your own menu contents, pass DOM nodes as `children` and omit `items`. Each menu adapter also exports a standalone item. Pass its content as `children`.

| Adapter | Export                | Import path               |
| ------- | --------------------- | ------------------------- |
| DOM     | `mountMenuListItem`   | `kit95/menu-list/dom`     |
| Vue     | `MenuListItem`        | `kit95/menu-list/vue`     |
| Solid   | `createMenuListItem`  | `kit95/menu-list/solid`   |
| Svelte  | `attachMenuListItem`  | `kit95/menu-list/svelte`  |
| Angular | `connectMenuListItem` | `kit95/menu-list/angular` |

Tooltip calls `onMouseEnter`, `onMouseLeave`, `onFocus` and `onBlur` when you enter or leave the trigger. Moving focus between children of the trigger keeps the tooltip open. Use `as`, `className`, `style` and `ref` on the tooltip label.

## Keyboard and focus

- Select accepts string and number values. Space opens the list. Type to find a label, press Enter to select it or Escape to cancel.
- Slider supports arrow keys, Home and End. Pass `step: null` and an array of marks to snap to those values.
- DatePicker uses arrow keys for days, Page Up and Page Down for months, and Shift with either page key for years. Changing `date` replaces the draft. OK returns a date in `YYYY-MM-DD` format. Supply `onCancel` to enable Cancel.
- MenuList needs unique item IDs. Arrow keys skip disabled items. Use `inline: true` for a horizontal menu.
- Tooltip opens on hover or focus and closes on Escape. A nested control can keep it open by calling `preventDefault()` or `stopPropagation()` on that key. For example, the first Escape closes TokenField suggestions and the next closes the tooltip. Pass a string or an existing element as `trigger`. The control restores the original element when destroyed.

## Render a Vue select on the server

Set `hydrate: true` on both the server and the client. On Node, Vue renders the native field inside its host. The form submits the selected values even if JavaScript never loads. Use `defaultValue` to preserve an edit made before hydration. A controlled `value` takes precedence over that edit.

```vue
<script setup>
import { SelectNative } from 'kit95/select/vue';

import 'kit95/select.css';

const paper = {
  hydrate: true,
  name: 'paper',
  ariaLabel: 'Paper sizes',
  multiple: true,
  defaultValue: ['a4', 'letter'],
  options: [
    { label: 'ISO', options: [{ value: 'a4', label: 'A4' }] },
    { value: 'letter', label: 'Letter' }
  ]
};
</script>

<template>
  <form method="get" data-kit95-theme="original">
    <SelectNative :options="paper" />
    <button>Print</button>
  </form>
</template>
```

Give lengths in `style` explicit CSS units, such as `style: { maxWidth: '260px' }`. Vue writes numeric style values without units on the server. The separate `width` option accepts a pixel count.

The server bundle must resolve the `node` condition for `kit95/select/vue`. Node and Vite's Node server builds do this by default. If you supply a default slot, Vue renders that slot instead. You can use a [static slot](fields.md#keep-edits-made-before-javascript-loads) in other server environments.

## Keep edits made before JavaScript loads

Render each picker inside its own host. The DOM, Vue, Solid, Angular and Svelte adapters accept `hydrate: true` on first mount. Vue can [render the select on Node](#render-a-vue-select-on-the-server). For the other pickers, use a static default slot as shown in [Fields](fields.md). The adapter reuses a matching native field, keeps its focus and reads its current value without calling change handlers.

```js
import { mountSelectNative } from 'kit95/select/dom';

const paper = mountSelectNative(document.getElementById('paper-host'), {
  hydrate: true,
  onChange(option) {
    console.log(option.value);
  }
});
```

These are the supported structures from the React components.

- **SelectNative** needs a `div.kit95-select[data-native]`. Inside `.kit95-select__trigger`, put a single `select.kit95-select__native` with options or labeled option groups followed by `.kit95-select__button`. For a multiple list, pass `multiple: true` alongside `hydrate: true` and on each update. The adapter keeps the original reset choices until you supply a value or default.
- **ColorInput** needs a `div.kit95-color-input` containing an `input.kit95-color-input__input` of type `color`, a `.kit95-color-input__preview` and a `.kit95-color-input__chevron`. The adapter updates the preview from the live input.
- **Slider** needs a `div.kit95-slider` with a range input with class `kit95-slider-input`, optional ticks, a `.kit95-slider-groove` and a `.kit95-slider-thumb`. For a custom tag, pass the matching `as` option. Set `data-step` on the frame and `data-value` on each tick. A step of `"null"` restricts edits to the marks. Supply `step` and `marks` explicitly when enhancing older markup without those attributes.

Any supplied `name`, `id` and `form` must match the server field. Slider also accepts its React frame ID. Without a match, the adapter leaves existing content in place and appends a new control. A controlled `value` takes precedence over pre-load edits. Destroying a reused picker restores the original markup and leaves its native field in the form.

Browsers do not enforce read-only behavior on select or color fields. These fields can receive focus and submit values before JavaScript loads. The adapter starts enforcing `readOnly` when it attaches. Use `disabled` to prevent edits from the start and omit the field from submission.

## Measure option updates

Keep the output of an earlier `pnpm run verify:package --examples ../kit95-apps`. Compare it with the current checkout in Chromium.

```sh
pnpm run build
node scripts/measure-data-controls.mjs --selects ../kit95-apps .
```

The script changes the selected label in lists of 1,000 and 5,000 options. It checks keyboard focus and the selected option in a native field and the active option in an open combobox. Each build gets eight mounts and 48 edits per size. Times include layout except for the columns ending in `Call`. A separate edit counts DOM mutations.

With 5,000 options in Chromium 156, a single label change in the open combobox produced 21 mutations, down from 10,028. The native field walks options in order, avoiding repeated searches for each option’s position.
