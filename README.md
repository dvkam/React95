# Kit95, Kit2000, KitXP and KitVista

Choose a Windows design and an integration. All four kits ship the same [34 component families](./examples/controls.md) for plain JavaScript and TypeScript, React, Vue, Angular, Solid and Svelte. Each package includes its own styles and optional framework peers. Load a theme and the stylesheets for the controls you use. When you [combine kits on one page](./docs/packed-styles.md#loading-several-kits-on-one-page), leave out the optional global reset.

| Package                         | Design                                         | Palettes                   |
| ------------------------------- | ---------------------------------------------- | -------------------------- |
| [Kit95](./packages/kit95)       | Windows 95                                     | 59                         |
| [Kit2000](./packages/kit2000)   | Windows 2000                                   | Original and high contrast |
| [KitXP](./packages/kitxp)       | Windows XP                                     | Original and high contrast |
| [KitVista](./packages/kitvista) | Windows Vista Basic with optional glass frames | Original and high contrast |

[Build Kit Explorer](./apps/explorer/) to compare the kits side by side. See [how the designs compare with Windows dialogs](./docs/visual-fidelity.md) and [check the rendered fonts and display scale on Windows](./docs/windows-checks.md). Pick a framework, edit a print form or copy the example files for any component. For the Kit95 workbench, run `pnpm run playground` or build the [packed playground](./playground/README.md#compare-framework-adapters).

This public repository uses a pnpm workspace. The private root holds the build tools. Each kit [builds and packs independently](./docs/releases.md). See [how the adapters work](./ARCHITECTURE.md#what-ships-today), [what the component freeze covers](./docs/kit95-freeze.md) and [how to test packed kits together](./internal/contracts/). Run commands at the root unless a guide says otherwise.

For pages that work with links and forms, start with [styled HTML](./examples/fields.md#render-fields-on-the-server). The [directory example](./examples/directory/) adds TokenField search suggestions when JavaScript loads. See [how to choose a rendering approach](./ARCHITECTURE.md#choose-how-much-javascript-to-send).

Run `pnpm start` for Storybook. The [example apps](./examples/README.md) install the same package your app will use.

Kit95 is a fork of [React95](https://github.com/react95-io/React95), originally created by [Artur Bień](https://github.com/arturbien) and its contributors. [CI](https://github.com/dvkam/React95/actions/workflows/ci.yml)

## Getting started

Use local builds of the four kits until their first npm releases. The [react95](https://www.npmjs.com/package/react95) package on npm belongs to the upstream project.

Build the tarball in the [dvkam/React95](https://github.com/dvkam/React95) checkout with Node 26:

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm --dir packages/kit95 pack --pack-destination ../..
```

Copy the tarball into your app and run:

```sh
pnpm add ./kit95-0.1.0.tgz
```

If you used an earlier build of this fork, replace the local `react95` dependency and change the package name in imports, including CSS and asset URLs. For example, use `kit95/tabs/core` instead of `react95/tabs/core`. Rename `.react95-*` classes, `--react95-*` custom properties and `data-react95-theme` attributes to `.kit95-*`, `--kit95-*` and `data-kit95-theme`.

### Choose a renderer

Use `kit95/<control>/dom` for a plain JavaScript mount. For example, [mount a FilterBar](./examples/controls.md#start-with-plain-html) with `kit95/filter-bar/dom`. The same guide shows the Vue, Angular, Solid, Svelte and React imports.

The package root, `kit95/react` and `kit95/<control>` are React entry points. Other frameworks can use their own entry points without installing React. Imports ending in `/core` provide lower-level helpers for applications that supply their own markup.

The Angular, Solid and Svelte adapters for **Tabs and NumberInput** now apply Kit95 classes by default, as Vue already does. If your template relies on the previous class-free output, pass `styled: false`. Existing `/core` defaults are unchanged. Keep your stylesheet imports.

### React with static CSS

Install `react@19` and `react-dom@19` and load a theme once in your app. Put its name on a common ancestor of the controls.

```tsx
import { Button } from 'kit95/react';

import 'kit95/themes/original.css';
import 'kit95/button.css';

export function Save() {
  return (
    <div data-kit95-theme='original'>
      <Button type='submit'>Save</Button>
    </div>
  );
}
```

You can also import the same Button from `kit95`, `kit95/button/react` or `kit95/button`. Each control family has its own stylesheet. For an app that uses most of them, replace the individual control stylesheets with one import of `kit95/controls.css`. Themes and the optional reset stay separate.

### Migrating from the styled-components build

**The root import now requires explicit CSS.** Apps that keep their imports unchanged will render unstyled controls until they load the stylesheets. Follow the Button example above, or import `kit95/controls.css` and a theme once in your entry file.

1. Replace `ThemeProvider` with `data-kit95-theme` on an ancestor. For portals, place the attribute on a shared ancestor such as `html`. For a custom theme, import `themeToCssVariables` from `kit95/themes/css` and apply its result to a parent element's `style`.
2. Load `kit95/reset.css` first if you used the global reset. Import your own overrides after the Kit95 styles and pass a `className` to the control. On the server, include the stylesheets in the page head. Kit95 no longer inserts style tags at render time.
3. Replace deprecated names and their corresponding props types. Remove the styling dependency from your app once nothing else uses it.

| Old import                                         | Replacement                                                                                                                      |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `Bar`                                              | `Handle`                                                                                                                         |
| `Cutout`, `StyledScrollView`                       | `ScrollView`                                                                                                                     |
| `Desktop`                                          | `Monitor`                                                                                                                        |
| `Divider`                                          | `Separator`                                                                                                                      |
| `Fieldset`                                         | `GroupBox`                                                                                                                       |
| `List`                                             | `MenuList`                                                                                                                       |
| `ListItem`, `StyledListItem`, `StyledMenuListItem` | `MenuListItem`                                                                                                                   |
| `NumberField`                                      | `NumberInput`                                                                                                                    |
| `Panel`                                            | `Frame`                                                                                                                          |
| `Progress`                                         | `ProgressBar`                                                                                                                    |
| `StyledColorInput`                                 | `ColorInput` for the whole picker or a native `<input type="color">` for the field alone                                         |
| `TextField`                                        | `TextInput`                                                                                                                      |
| `Tree`                                             | `TreeView`                                                                                                                       |
| `createScrollbars`                                 | Import `kit95/common.css` and add `kit95-scrollbars` to the scrolling element. Add `kit95-scrollbars-flat` for the flat variant. |

`StyledButton` remains an alias of `Button`. The root entry exports both `DatePicker` and its earlier name `DatePicker__UNSTABLE`.

### Framework-neutral CSS themes

For a single theme, import its stylesheet. If users can switch themes, choose the combined file instead.

```js
import 'kit95/themes/original.css';
// Or load all 59 themes and switch with data-kit95-theme="<name>":
import 'kit95/themes/all.css';
```

Every theme defines 30 `--kit95-*` custom properties (for example `var(--kit95-material)` and `var(--kit95-material-text)`).

To reset browser defaults, import the optional reset before your component styles.

```js
import 'kit95/reset.css';
```

In plain HTML, link `dist/reset.css` before the theme and component stylesheets.

### Plain HTML example

The [HTML store](./examples/html/README.md) uses native form controls, Kit95 styles and `kit95/tabs/core`. Its browser benchmark compares total HTTP bytes for the same store with HTML, React root imports and standalone React imports.

### Vue example and standalone styles

Vue 3 apps can import the Tabs adapter and standalone styles without installing React.

```js
import 'kit95/reset.css'; // optional
import 'kit95/themes/all.css';
import 'kit95/anchor.css';
import 'kit95/button.css';
import 'kit95/checkbox.css';
import 'kit95/groupbox.css';
import 'kit95/tabs.css';
import { Tab, TabBody, Tabs } from 'kit95/tabs/vue';
```

See [`examples/vue`](./examples/vue/README.md) for a working Vue 3.5 and Vite 8 app that switches themes with `data-kit95-theme` and uses the Vue adapter for multi-row tabs.

### Angular standalone CSS example

Angular 22 apps can use Tabs and NumberInput without installing React. Import the theme and control stylesheets from the global stylesheet.

```css
@import 'kit95/reset.css'; /* optional */
@import 'kit95/themes/all.css';
@import 'kit95/anchor.css';
@import 'kit95/button.css';
@import 'kit95/checkbox.css';
@import 'kit95/groupbox.css';
@import 'kit95/tabs.css';
```

See [`examples/angular`](./examples/angular/README.md) for an Angular 22 app that switches themes with `data-kit95-theme` and uses `createAngularTabs` from `kit95/tabs/angular` for multi-row tabs.

### Submitting a controlled NumberInput in React

Import `NumberInput` from `kit95/number-input`. With a controlled `value`, update the parent in `onChange` as the user types. A clear reports `Number.NaN`. Keep that value to display an empty controlled field. A partial number such as a minus sign leaves the parent value alone.

When focus leaves the field or a spin button, React can still have a parent update in its queue. The control waits for React to commit that update before it reports a blur through `onChange`. An accepted form reset discards the pending blur.

A browser submission reads the rendered field. If the same event handler changes the parent value and submits the form, commit the change first. The same rule applies to `new FormData(form)`.

```jsx
import { flushSync } from 'react-dom';

function submitFive(form, setQuantity) {
  flushSync(() => setQuantity(5));
  form.requestSubmit();
}
```

If a reset listener changes the quantity and you submit right after the reset, call `flushSync(() => form.reset())` before `form.requestSubmit()`. This lets the browser restore the native default before React renders the new value. The browser checks constraints before it fires the submit event, so an invalid native default can block submission if it remains in the field.

### Tabs in this fork

For styled tabs, see [Vue](./examples/vue/README.md), [Angular](./examples/angular/README.md), [Solid](./examples/solid/README.md), [Svelte](./examples/svelte/README.md) and the React example below. To add keyboard behavior to existing HTML, use `kit95/tabs/core`.

Import Tabs from `kit95/tabs` and load both stylesheets. For a custom theme, apply `themeToCssVariables(theme)` to a parent element's `style` instead of importing a theme stylesheet.

```jsx
import { Tab, TabBody, Tabs } from 'kit95/tabs';
import { useState } from 'react';

import 'kit95/themes/original.css';
import 'kit95/tabs.css';

function Settings() {
  const [selected, setSelected] = useState('display');
  return (
    <>
      <Tabs aria-label='Settings' value={selected} onChange={setSelected}>
        <Tab
          type='button'
          id='display'
          value='display'
          aria-controls='settings'
        >
          Display
        </Tab>
        <Tab type='button' id='mouse' value='mouse' aria-controls='settings'>
          Mouse
        </Tab>
      </Tabs>
      <TabBody
        tabIndex={0}
        id='settings'
        role='tabpanel'
        aria-labelledby={selected}
      >
        {selected === 'display' ? 'Resolution' : 'Pointer speed'}
      </TabBody>
    </>
  );
}
```

For plain HTML, serve the CSS and keyboard module from the build. Left and Right follow the visual direction and wrap at the ends. In right-to-left layouts, Left advances to the next enabled tab. Home and End select the first and last enabled tabs. Up and Down switch rows. Native buttons handle Enter and Space.

```html
<link rel="stylesheet" href="dist/themes/original.css" />
<link rel="stylesheet" href="dist/tabs.css" />
<div
  class="kit95-tabs"
  id="options"
  role="tablist"
  aria-label="Settings"
  data-multi-row="true"
>
  <div class="kit95-tab-row" data-row-index="1">
    <button
      type="button"
      class="kit95-tab"
      role="tab"
      id="sound"
      aria-controls="settings"
      aria-selected="false"
      tabindex="-1"
    >
      Sound
    </button>
    <button
      type="button"
      class="kit95-tab"
      role="tab"
      id="printer"
      aria-controls="settings"
      aria-selected="false"
      tabindex="-1"
      disabled
    >
      Printer
    </button>
  </div>
  <div class="kit95-tab-row" data-row-index="0">
    <button
      type="button"
      class="kit95-tab"
      role="tab"
      id="display"
      aria-controls="settings"
      aria-selected="true"
      tabindex="0"
    >
      Display
    </button>
    <button
      type="button"
      class="kit95-tab"
      role="tab"
      id="mouse"
      aria-controls="settings"
      aria-selected="false"
      tabindex="-1"
    >
      Mouse
    </button>
  </div>
</div>
<div
  class="kit95-tab-body"
  id="settings"
  role="tabpanel"
  aria-labelledby="display"
  tabindex="0"
>
  Resolution
</div>
<script type="module">
  import { handleTabKeyDown } from './dist/Tabs/keyboard.js';

  const list = document.getElementById('options');
  const panel = document.getElementById('settings');
  const tabs = list.querySelectorAll('[role="tab"]');
  const content = {
    display: 'Resolution',
    mouse: 'Pointer speed',
    sound: 'Volume'
  };
  list.addEventListener('keydown', handleTabKeyDown);
  for (const tab of tabs) {
    tab.onclick = () => {
      for (const item of tabs) {
        item.setAttribute('aria-selected', String(item === tab));
        item.tabIndex = item === tab ? 0 : -1;
      }
      panel.setAttribute('aria-labelledby', tab.id);
      panel.textContent = content[tab.id];
      if (tab.parentElement !== list.lastElementChild)
        list.append(tab.parentElement);
      tab.focus();
    };
  }
</script>
```

Bundlers can import `handleTabKeyDown` from `kit95/tabs/keyboard` without React. Keep `data-row-index` stable when moving rows. React handles this for you when you set `rows` above one.

### Experimental date picker

`kit95/date-picker` exports `DatePicker`. Its stylesheet includes the styles for the window, fields and buttons. The root entry keeps the `DatePicker__UNSTABLE` name.

```jsx
import { DatePicker } from 'kit95/date-picker';
import { useState } from 'react';

import 'kit95/themes/original.css';
import 'kit95/date-picker.css';

function ReportDate() {
  const [chosen, setChosen] = useState('2024-01-31');
  return (
    <>
      <DatePicker date={chosen} onAccept={setChosen} />
      <output>{chosen}</output>
    </>
  );
}
```

`date` sets the initial day. If you omit it, the picker opens on today's UTC date. OK passes a `YYYY-MM-DD` string to `onAccept`. To enable Cancel, provide an `onCancel` click handler. The picker supports years 1 through 9999. Moving to a shorter month selects its last day if the previous day does not exist.

Tab to the selected day. Left and Right move by one day, Up and Down by one week. Home and End go to Sunday and Saturday. Page Up and Page Down change months. Hold Shift with either key to change years.

For a lighter calendar, import `DatePickerWithNativeMonth` from the same entry. It keeps the Windows 95 frame, year buttons and keyboard grid. The browser draws the open month list and handles typeahead. Use `DatePicker` when you need the custom menu.

The live previews use the native month list. Import `mountDatePickerWithNativeMonth` for HTML, `connectDatePickerWithNativeMonth` for Angular, `createDatePickerWithNativeMonth` for Solid or `attachDatePickerWithNativeMonth` for Svelte. Vue and React export `DatePickerWithNativeMonth`. Both versions accept the same date and callbacks.

For a form that works without JavaScript, [render a native date field](examples/fields.md#render-a-date-field). You can add the Windows 95 calendar later. The same input keeps its name, value and validation rules.

`kit95/date-picker/core` exports the calendar helpers without React. The `DatePickerDate` type uses months 1 through 12. `getDatePickerWeeks` returns six weeks of day numbers with `null` in cells outside the month.

### Select menus

`Select` and `SelectNative` share one stylesheet. `Select` accepts typed option values and renders a listbox. `SelectNative` renders a browser select with string values.

```jsx
import { Select, SelectNative } from 'kit95/select';

import 'kit95/themes/original.css';
import 'kit95/select.css';

const months = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' }
];

function ReportDates() {
  return (
    <form>
      <Select
        aria-label='Start month'
        name='start'
        options={months}
        defaultValue={1}
        width={160}
      />
      <SelectNative
        aria-label='End month'
        name='end'
        options={months.map(month => ({
          ...month,
          value: String(month.value)
        }))}
        defaultValue='2'
        width={160}
      />
    </form>
  );
}
```

With `Select`, press Enter, Space, Up or Down to open the list. Home and End move to the first and last options. Enter selects the active option. Escape closes the list and keeps the previous value. Type a prefix to find an option, or repeat its first letter to cycle through matches.

A form reset restores an uncontrolled menu's default. A canceled reset leaves the choice alone. After `form.reset()` returns, `new FormData(form)` and form submissions use the restored choice, including when several fields share a name. The custom menu can update its displayed label on the next task. A controlled menu keeps the value supplied by its parent.

Use unique values in `SelectNative` if you reorder choices. A single select resets to the first matching option. For [multiple selection](examples/pickers.md#choose-several-options), pass `multiple` and arrays of strings for `value` or `defaultValue`. The callback receives all selected options in document order. The browser submits a separate form entry for each enabled selection.

Applications with their own rendering code can import `getSelectState`, `getSelectKeyAction`, `moveSelectIndex` and `searchSelectOptions` from `kit95/select/core`. These functions run without React or the DOM. Keep the active option separate from the selected value until the user commits a choice.

### Text, color and radio inputs

Each React 19 import has a matching stylesheet. The color picker includes its own button and separator styles.

```jsx
import { ColorInput } from 'kit95/color-input';
import { Radio } from 'kit95/radio';
import { TextInput } from 'kit95/text-input';

import 'kit95/themes/original.css';
import 'kit95/color-input.css';
import 'kit95/radio.css';
import 'kit95/text-input.css';

function Preferences() {
  return (
    <form>
      <label htmlFor='notes'>Notes</label>
      <TextInput id='notes' name='notes' multiline rows={3} />
      <fieldset>
        <legend>Notifications</legend>
        <Radio name='alerts' value='all' label='All' defaultChecked />
        <Radio name='alerts' value='none' label='None' />
      </fieldset>
      <label htmlFor='accent'>Accent color</label>
      <ColorInput id='accent' name='accent' defaultValue='#008080' />
      <button type='reset'>Reset</button>
    </form>
  );
}
```

All three controls forward refs to the native input. With `multiline`, the ref points to a textarea. Use a six-digit hex color for `ColorInput`. Radios with the same `name` form a group. Arrow keys move the selection, and a form reset restores `defaultChecked`.

### GroupBox in this fork

When `GroupBox` renders its default native `<fieldset>` with `disabled`, it sets the native `disabled` attribute alongside `aria-disabled="true"` and `data-disabled`. Descendant form controls outside the first `<legend>` become non-interactive and are excluded from form submission. Controls placed inside `label` remain inside the first `<legend>`, so an interactive `Checkbox` in the legend can still re-enable the group. Earlier versions applied only visual disabled styling. Pass `aria-disabled="true"` without `disabled` if you need visual disabled styling without disabling descendant controls.

### Layout controls

Each control has a standalone stylesheet. Load only the ones you use. Plain HTML and framework templates can use the same classes and attributes.

```js
import 'kit95/themes/original.css';
import 'kit95/app-bar.css';
import 'kit95/toolbar.css';
import 'kit95/handle.css';
import 'kit95/separator.css';
import 'kit95/frame.css';
```

```html
<header class="kit95-app-bar" data-position="relative">
  <div class="kit95-toolbar">
    <span class="kit95-handle" style="height: 24px"></span>
    Files
    <div
      class="kit95-separator"
      data-orientation="vertical"
      style="height: 24px"
    ></div>
    <div class="kit95-frame" data-variant="status">Ready</div>
  </div>
</header>
```

Use the same stylesheets with these React 19 imports.

```jsx
import { AppBar } from 'kit95/app-bar';
import { Frame } from 'kit95/frame';
import { Handle } from 'kit95/handle';
import { Separator } from 'kit95/separator';
import { Toolbar } from 'kit95/toolbar';

function FileBar() {
  return (
    <AppBar position='relative'>
      <Toolbar>
        <Handle as='span' size={24} />
        Files
        <Separator orientation='vertical' size={24} />
        <Frame variant='status'>Ready</Frame>
      </Toolbar>
    </AppBar>
  );
}
```

- `AppBar` defaults to fixed positioning. Set `position` or `data-position` to `relative` to keep it in the document flow.
- Use `noPadding` or `data-no-padding` to remove the toolbar's 4px padding.
- `Frame` defaults to `window`. Use `variant` or `data-variant` to select `button`, `field` or `status`. Add `shadow` or `data-shadow="true"` for a drop shadow.
- `size` sets the width of a horizontal separator or the height of a vertical separator or handle. It accepts a CSS length or a number of pixels and defaults to `100%`.

### Avatar, Counter, Hourglass and Monitor

Each control has a standalone stylesheet.

```jsx
import 'kit95/themes/original.css';
import 'kit95/avatar.css';
import 'kit95/counter.css';
import 'kit95/hourglass.css';
import 'kit95/monitor.css';
import { Avatar } from 'kit95/avatar';
import { Counter } from 'kit95/counter';
import { Hourglass } from 'kit95/hourglass';
import { Monitor } from 'kit95/monitor';

function Status() {
  return (
    <Monitor backgroundStyles={{ background: '#008080' }}>
      <Avatar size={32}>MK</Avatar>
      <Counter value={95} minLength={3} />
      <Hourglass role='img' aria-label='Saving' />
    </Monitor>
  );
}
```

Plain HTML uses the same stylesheets. For an image avatar, add `data-image` and replace the initials with an `img` and its alternative text.

```html
<div class="kit95-avatar">MK</div>
<div class="kit95-counter" data-size="md">
  <span data-digit="5">
    <span>5</span>
    <i></i><i></i><i></i><i></i><i></i><i></i><i></i>
  </span>
</div>
<div class="kit95-hourglass" role="img" aria-label="Saving"><span></span></div>
<div class="kit95-monitor">
  <div class="kit95-monitor-inner">
    <div class="kit95-monitor-body">
      <div class="kit95-monitor-screen">Ready</div>
    </div>
    <div class="kit95-monitor-stand"></div>
  </div>
</div>
```

Repeat the `data-digit` span for each digit. Its text gives screen readers the number. CSS lights the seven segments or shows the text in forced colors. Counters keep the digits in order in right-to-left layouts. For a minus sign or decimal point, omit the seven `i` elements. The hourglass shows its first frame when the user requests reduced motion.

### File selection and transfers

Try the [plain HTML example and React guide](./examples/transfers/README.md) to pick or drop files, retry one failed transfer and cancel an active attempt. The app supplies the transport. `kit95/file-drop-field/core` and `kit95/transfer-queue/core` work without React. Import `kit95/file-drop-field.css` and `kit95/transfer-queue.css` for the standalone styles.

### Progress bars

Import `kit95/progress-bar.css` to draw a progress bar without JavaScript. Keep the visual percentage and `aria-valuenow` in sync. The tile variant rounds to the nearest 17px block as the container changes width.

```html
<div
  class="kit95-progress-bar"
  role="progressbar"
  aria-label="Copying files"
  aria-valuenow="45"
  data-variant="tile"
  style="--kit95-progress-value: 45%"
>
  <span class="kit95-progress-bar__track" aria-hidden="true">
    <span class="kit95-progress-bar__value"></span>
  </span>
</div>
```

For a continuous bar, omit `data-variant`. Put `45%` inside the value span and set its `data-label="45%"` to keep the number readable on both sides of the fill.

React sets these values for you. This import needs React and the stylesheet.

```jsx
import { ProgressBar } from 'kit95/progress-bar';

import 'kit95/progress-bar.css';

export function CopyStatus({ percent }) {
  return <ProgressBar aria-label='Copying files' value={percent} />;
}
```

Values outside 0 to 100 stop at the nearest endpoint. Omit `value` when the total is unknown. The bar stays empty and omits `aria-valuenow`. The `hideValue` prop hides the text and keeps the percentage available to assistive technology.

### Sortable tables

Load `kit95/table.css` to style a native table. Keep the table in a `.kit95-table-frame` so wide columns can scroll without moving the whole page. Use a button inside a sortable heading. Enter and Space activate the button without custom key handlers.

```html
<div class="kit95-table-frame">
  <table class="kit95-table" aria-label="Files">
    <thead class="kit95-table-head">
      <tr class="kit95-table-row">
        <th class="kit95-table-heading" scope="col" aria-sort="ascending">
          <button type="button" class="kit95-table-sort">
            Name <span aria-hidden="true">▲</span>
          </button>
        </th>
      </tr>
    </thead>
    <tbody class="kit95-table-body">
      <tr class="kit95-table-row">
        <td class="kit95-table-cell">Readme.txt</td>
      </tr>
    </tbody>
  </table>
</div>
```

The example shows the current order. To change it, keep the active column and direction in your application. Call `nextTableSort(column, current)` from `kit95/table/core` when a user activates a sort button. It starts a new column in ascending order and reverses the current column. Reorder your rows with the returned direction and update the headers with `getTableSortAttributes(direction)`. Omit `aria-sort` on inactive headings.

React apps can import all six parts from `kit95/table` and load the same CSS. With a text label, pass `onSort` to render a native button. Pass `sort` only for the active column. Omit `onSort` when you supply your own controls.

```tsx
import { TableHeadCell } from 'kit95/table';
import { nextTableSort, type TableSort } from 'kit95/table/core';

import 'kit95/table.css';

export function NameHeading({
  sort,
  onChange
}: {
  sort: TableSort<'name' | 'size'>;
  onChange: (sort: TableSort<'name' | 'size'>) => void;
}) {
  return (
    <TableHeadCell
      scope='col'
      sort={sort.column === 'name' ? sort.direction : null}
      onSort={() => onChange(nextTableSort('name', sort))}
    >
      Name
    </TableHeadCell>
  );
}
```

The [Table story](./internal/renderers/src/Table/Table.stories.tsx) sorts filenames as text and file sizes as numbers. The [documents report](./examples/data-controls.md#group-columns-in-html) uses two header rows, column groups and a footer. It works as plain HTML or with the [Table adapters](./examples/data-controls.md#build-a-table-by-section). Use [server sorting](./examples/data-controls.md#sort-on-the-server) for a report that works without client JavaScript.

### Keyboard menus

Load `kit95/menu-list.css` and your theme. Give each menu a label. Tab enters the menu once. Arrow keys move between enabled items. Type the start of a label to find a command. Enter and Space activate it. A popup owner handles Escape and returns focus to the trigger.

```html
<ul class="kit95-menu-list" id="file-actions" role="menu" aria-label="File">
  <li class="kit95-menu-item" role="menuitem" tabindex="0">Open</li>
  <li class="kit95-menu-item" role="menuitem" aria-disabled="true">Save</li>
  <li class="kit95-menu-item" role="menuitem">Print</li>
</ul>
```

```js
import { createMenuController } from 'kit95/menu-list/core';

const menu = document.getElementById('file-actions');
const controller = createMenuController(menu);
// Register click handlers for your commands.
// Call controller.destroy() when you remove the menu.
```

React attaches the controller for you. Set `inline` for horizontal navigation. If your app already controls focus, pass `manageFocus={false}`.

```tsx
import { MenuList, MenuListItem } from 'kit95/menu-list';

import 'kit95/menu-list.css';

export function PrintMenu() {
  return (
    <MenuList aria-label='Document'>
      <MenuListItem onClick={() => window.print()}>Print</MenuListItem>
      <MenuListItem disabled>Print selection</MenuListItem>
    </MenuList>
  );
}
```

### Slider

Give each slider an accessible name with `aria-label` or `aria-labelledby`. The native range input handles focus, form submission and reset. The ref still points to the wrapper.

```jsx
import 'kit95/themes/original.css';
import 'kit95/slider.css';
import { Slider } from 'kit95/slider';

function Volume() {
  return (
    <Slider aria-label='Volume' name='volume' defaultValue={25} step={5} />
  );
}
```

Use `value` and `onChange` to control the slider. `onChangeCommitted` runs on release or after a keyboard step. Horizontal sliders follow the reading direction. Vertical sliders increase toward the top.

Use `step={null}` with `marks={[{ value: 0 }, { value: 25 }, { value: 100 }]}` to limit the choices to those values. For a regular scale, `marks` draws a tick at each step. If that would create more than 10,000 ticks, the slider skips automatic ticks. Pass a shorter list of marks to show selected intervals.

For plain HTML, load the same stylesheets and attach the controller to the wrapper.

```html
<div class="kit95-slider" style="--kit95-slider-position: 25%">
  <input
    class="kit95-slider-input"
    aria-label="Volume"
    name="volume"
    type="range"
    min="0"
    max="100"
    step="5"
    value="25"
  />
  <span class="kit95-slider-groove"></span>
  <span class="kit95-slider-thumb"></span>
</div>
```

```js
import { createSliderController } from 'kit95/slider/core';

const slider = createSliderController(document.querySelector('.kit95-slider'));
// Call slider.destroy() when you remove the control.
```

### Tooltips

Use a tooltip for extra detail. Keep the button name and essential instructions visible. The description stays open while the pointer or focus remains inside the trigger. Escape dismisses it without moving focus.

```tsx
import { Tooltip } from 'kit95/tooltip';

import 'kit95/tooltip.css';

export function PrintButton() {
  return (
    <Tooltip text='Print the current document' enterDelay={300}>
      <button type='button' onClick={() => window.print()}>
        Print
      </button>
    </Tooltip>
  );
}
```

With plain HTML, load the same CSS. Give the tooltip a unique ID. The controller adds that ID to the button's existing descriptions and keeps the label within the viewport.

```html
<div class="kit95-tooltip-trigger" id="print-action">
  <span id="print-help" class="kit95-tooltip" role="tooltip" hidden>
    Print the current document
  </span>
  <button type="button">Print</button>
</div>
```

```js
import { createTooltipController } from 'kit95/tooltip/core';

const trigger = document.getElementById('print-action');
const help = document.getElementById('print-help');
const tooltip = createTooltipController(trigger, help, { enterDelay: 300 });
trigger.querySelector('button').onclick = () => window.print();
// Call tooltip.destroy() when you remove the trigger.
```

### TreeView

Give the tree a name and each item a unique, stable ID. A branch has an `items` array. Use `expanded` and `selected` with `onNodeToggle` and `onNodeSelect` to control the tree.

```jsx
import { TreeView } from 'kit95/tree-view';

import 'kit95/themes/original.css';
import 'kit95/tree-view.css';

const files = [
  { id: 1, label: 'Mail', items: [{ id: 2, label: 'Letter.txt' }] }
];

function Inbox() {
  return (
    <TreeView
      aria-label='Files'
      tree={files}
      defaultExpanded={[1]}
      defaultSelected={2}
    />
  );
}
```

Tab enters the tree once. Up and Down move between enabled items. Right opens a branch or enters it. Left closes a branch or moves to its parent. These two keys swap in right-to-left layouts. Home and End jump to the first and last items. Type a label prefix to find an item.

The selected label now stays highlighted when focus moves. A dotted outline marks the focused label. Click, Enter or Space selects an item and toggles it if it has children. If a parent closes the focused branch, focus returns to the nearest visible ancestor.

For plain HTML, load the same stylesheets and use the controller with native disclosures and buttons. Give each disclosure the same name as its visible summary. The branch takes its name from the disclosure. Child items keep their own names when the branch opens.

```html
<ul class="kit95-tree-view" id="files" role="tree" aria-label="Files">
  <li class="kit95-tree-item" role="treeitem" aria-expanded="true">
    <details class="kit95-tree-details" aria-label="Mail" open>
      <summary class="kit95-tree-summary">
        <span class="kit95-tree-title">
          <span class="kit95-tree-icon" aria-hidden="true"></span>
          <span class="kit95-tree-text">Mail</span>
        </span>
      </summary>
      <ul class="kit95-tree-group" role="group">
        <li class="kit95-tree-item" role="treeitem" aria-selected="true">
          <button type="button" class="kit95-tree-title">
            <span class="kit95-tree-icon" aria-hidden="true"></span>
            <span class="kit95-tree-text">Letter.txt</span>
          </button>
        </li>
      </ul>
    </details>
  </li>
</ul>
```

```js
import { createTreeViewController } from 'kit95/tree-view/core';

const tree = createTreeViewController(document.getElementById('files'));
// Call tree.sync() after changing the markup and tree.destroy() on removal.
```

### Optional fonts

Load the original fonts from the package in your app stylesheet.

```css
@font-face {
  font-family: 'MS Sans Serif';
  src: url('kit95/fonts/ms_sans_serif.woff2') format('woff2');
  font-weight: 400;
  font-display: swap;
}

@font-face {
  font-family: 'MS Sans Serif';
  src: url('kit95/fonts/ms_sans_serif_bold.woff2') format('woff2');
  font-weight: 700;
  font-display: swap;
}

body {
  font-family: 'MS Sans Serif', sans-serif;
}
```

### Contributing

We welcome designs for modern tasks such as comparing versions, filtering a list or managing a file transfer. Show how the design works with a keyboard and at a width of 320 pixels. Include empty, pending and error states where they apply.

If you want to help with this fork, [open a pull request](https://github.com/dvkam/React95/pulls). The GitHub issue tracker is disabled on this fork repository.

### Credits

Kit95 was forked from [React95](https://github.com/react95-io/React95), created by [Artur Bień](https://github.com/arturbien) and the upstream React95 contributors. The original MIT license and copyright notice remain in [LICENSE](./LICENSE). The [Kit95 web fonts](./packages/kit95/README.md#font-credits) use a separate Creative Commons Attribution-ShareAlike 3.0 license.
