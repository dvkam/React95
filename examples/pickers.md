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

## Keyboard and focus

- Select accepts string and number values. Space opens the list. Type to find a label, press Enter to select it or Escape to cancel.
- Slider supports arrow keys, Home and End. Pass `step: null` and an array of marks to snap to those values.
- DatePicker uses arrow keys for days, Page Up and Page Down for months, and Shift with either page key for years. Changing `date` replaces the draft. OK returns a date in `YYYY-MM-DD` format. Supply `onCancel` to enable Cancel.
- MenuList needs unique item IDs. Arrow keys skip disabled items. Use `inline: true` for a horizontal menu.
- Tooltip opens on hover or focus and closes on Escape. Pass a string or an existing element as `trigger`. The control restores the original element when destroyed.
