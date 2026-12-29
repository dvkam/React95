# KitXP

KitXP styles all 34 Kit95 component families for Windows XP. Use the same import paths with the package name `kitxp`. The library supports plain JavaScript, React, Angular, Vue, Solid and Svelte.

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

Use `kitxp/controls.css` to load all 34 families at once. Set `data-kitxp-theme="original"` on the container. KitXP supplies its own CSS, classes and variables. For high contrast, import `kitxp/themes/highContrast.css` and set `data-kitxp-theme="highContrast"` on the container. Kit95's legacy reset, fonts and other palettes stay in Kit95.
