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
no finite value omits `aria-valuenow`. Finite values are clamped to 0–100.

Import the corresponding CSS for each additional control. AppBar, Toolbar,
Frame, ScrollView and Monitor accept children. Avatar shows its children when
no image source is set. Avatar, Handle, Hourglass and Separator take a numeric
pixel size or a CSS length. Counter pads its value to `minLength` digits,
including the minus sign.
