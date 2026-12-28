# Composing native layout controls

Pass text, a DOM child, or an array of both as `children`. You can mount another
control inside a child element before placing it in a window. Keep that element
in subsequent updates to preserve the control's focus and local state.

```ts
import 'kit95/window.css';
import 'kit95/groupbox.css';
import 'kit95/progress-bar.css';
import { mountGroupBox } from 'kit95/groupbox/dom';
import { mountProgressBar } from 'kit95/progress-bar/dom';
import { mountWindow } from 'kit95/window/dom';

const content = document.createElement('div');
const meter = document.createElement('div');
const progress = mountProgressBar(meter, { ariaLabel: 'Copying files' });
const group = mountGroupBox(content, { label: 'Transfer', children: meter });
const panel = mountWindow(document.body, {
  header: 'Backup',
  children: content
});

function report(value: number) {
  progress.update({ ariaLabel: 'Copying files', value });
}

function dispose() {
  progress.destroy();
  group.destroy();
  panel.destroy();
}
```

Omit `header` to place children directly inside the window. The same DOM entry
also exports `mountWindowHeader` and `mountWindowContent` for custom layouts.
Setting `resizable` adds a handle for your resize code.

Use `disabled` to disable fields in a native group box. Use `'aria-disabled': true`
for disabled styling while keeping native controls enabled. A progress bar with
no finite value omits `aria-valuenow`. Kit95 limits finite values to 0 through 100.

The progress bar swaps the label and fill colors where the fill crosses the
percentage. The tiled variant uses the same colors for its blocks and track.
For a custom theme, check `progress` against `materialTextInvert`. Use a ratio
of at least 4.5:1 so the text stays readable on both sides.

Import the corresponding CSS for each additional control. AppBar, Toolbar,
Frame, ScrollView and Monitor accept children. Avatar shows its children when
no image source is set. Avatar, Handle, Hourglass and Separator take a numeric
pixel size or a CSS length. Counter pads its value to `minLength` digits,
including the minus sign.

## Scroll a panel with the keyboard

Set `scrollLabel` to name the part of a ScrollView that scrolls. Tab to that
region and press Page Down to read more. The browser handles scrolling.
A label on the outer frame stays on that frame.

```ts
import 'kit95/scrollview.css';
import { mountScrollView } from 'kit95/scrollview/dom';

const notes = mountScrollView(document.body, {
  scrollLabel: 'Project notes',
  style: { height: 120, width: 240 },
  children: 'Review the print layout. '.repeat(30)
});
```

All six renderers accept `scrollLabel`. React includes the region and its
tab stop in the server HTML. Omit the label or clear it to remove the added
tab stop and region name. Some browsers also let people tab to scrolling
areas by default.

## Read the window and its resize handle

The five browser adapters accept a callback or a `{ current: null }` object in
`ref`. It points to the rendered element inside the host. A window also
accepts `resizeRef` for the handle. Use it to attach your own resize behavior.
A callback receives `null` when you replace the ref, remove the element or
destroy the control.

```ts
import { mountWindow } from 'kit95/window/dom';

const handle = { current: null as HTMLSpanElement | null };
const panel = mountWindow(document.body, {
  header: 'Notes',
  children: 'Drag the corner to resize.',
  resizable: true,
  resizeRef: handle,
  style: { width: 320 }
});
```

Numeric lengths such as `width: 320` use pixels. Unitless values such as
`opacity: 0.8` and CSS custom properties keep their number. Use a string for
other units.
