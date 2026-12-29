# KitXP

KitXP supplies Windows XP styles for Window, Button, TextInput, Tabs, NumberInput and Select. Use SelectNative when a form needs option groups or native submission. This pilot uses the same component paths as Kit95, with the package name `kitxp`.

Build a local tarball at the workspace root.

```sh
pnpm --filter kitxp run build
pnpm --dir packages/kitxp pack --pack-destination ../..
```

Install that tarball in a consumer app. Load a palette and the stylesheet for the component.

```ts
import 'kitxp/themes/original.css';
import 'kitxp/button.css';
import { mountButton } from 'kitxp/button/dom';

const host = document.createElement('div');
host.dataset.kitxpTheme = 'original';
document.body.append(host);
const button = mountButton(host, { children: 'Print' });
```

Call `button.destroy()` when you remove the host. For React, import `Button` from `kitxp/button/react`. See [the six framework examples](https://github.com/dvkam/React95/tree/master/internal/contracts/fixtures) for a form that also runs in plain JavaScript. The test runner substitutes the selected package name in each import.

Use `kitxp/controls.css` to load all six families at once. Set `data-kitxp-theme="original"` on the container. KitXP supplies its own CSS, classes and variables. Keep your application's reset outside the kit.
