# KitVista

KitVista styles all 34 Kit95 component families for Windows Vista Basic. Use the same import paths with the package name `kitvista`. The library supports plain JavaScript, React, Angular, Vue, Solid and Svelte.

Build a local tarball at the workspace root.

```sh
pnpm --filter kitvista run build
pnpm --dir packages/kitvista pack --pack-destination ../..
```

Install that tarball in a consumer app. Load a palette and the stylesheet for the component.

```ts
import 'kitvista/themes/original.css';
import 'kitvista/button.css';
import { mountButton } from 'kitvista/button/dom';

const host = document.createElement('div');
host.dataset.kitvistaTheme = 'original';
document.body.append(host);
const button = mountButton(host, { children: 'Print' });
```

Call `button.destroy()` when you remove the host. For React, import `Button` from `kitvista/button/react`. See [the six framework examples](https://github.com/dvkam/React95/tree/master/internal/contracts/fixtures) for a form that also runs in plain JavaScript. The test runner substitutes the selected package name in each import.

Use `kitvista/controls.css` to load all 34 families at once. Set `data-kitvista-theme="original"` on the container. KitVista supplies its own CSS, classes and variables. For high contrast, import `kitvista/themes/highContrast.css` and set `data-kitvista-theme="highContrast"` on the container. Kit95's legacy reset, fonts and other palettes stay in Kit95.

## Glass window frames

The default window uses an opaque frame. To enable glass, import `kitvista/glass.css` after the window styles. Put `data-kitvista-glass="true"` and `data-kitvista-theme="original"` on the same container. Give the window a header followed by its content. The content stays opaque.

```ts
import 'kitvista/themes/original.css';
import 'kitvista/window.css';
import 'kitvista/glass.css';
import { mountWindow } from 'kitvista/window/dom';

const desktop = document.createElement('main');
desktop.dataset.kitvistaTheme = 'original';
desktop.dataset.kitvistaGlass = 'true';
document.body.append(desktop);
const windowControl = mountWindow(desktop, {
  header: 'Print queue',
  children: 'No jobs waiting.'
});
```

The effect requires backdrop filters and an explicit browser preference for normal transparency. High contrast, forced colors and reduced transparency keep the frame opaque. Call `windowControl.destroy()` on teardown.
