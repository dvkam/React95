# Kit2000

Kit2000 styles all 34 Kit95 component families for Windows 2000. Use the same import paths with the package name `kit2000`. The library supports plain JavaScript, React, Angular, Vue, Solid and Svelte.

Build a local tarball at the workspace root.

```sh
pnpm --filter kit2000 run build
pnpm --dir packages/kit2000 pack --pack-destination ../..
```

Install that tarball in a consumer app. Load a palette and the stylesheet for the component.

```ts
import 'kit2000/themes/original.css';
import 'kit2000/button.css';
import { mountButton } from 'kit2000/button/dom';

const host = document.createElement('div');
host.dataset.kit2000Theme = 'original';
document.body.append(host);
const button = mountButton(host, { children: 'Print' });
```

Call `button.destroy()` when you remove the host. For React, import `Button` from `kit2000/button/react`. See [the six framework examples](https://github.com/dvkam/React95/tree/master/internal/contracts/fixtures) for a form that also runs in plain JavaScript. The test runner substitutes the selected package name in each import.

Use `kit2000/controls.css` to load all 34 families at once. Set `data-kit2000-theme="original"` on the container. Kit2000 supplies its own CSS, classes and variables. For high contrast, import `kit2000/themes/highContrast.css` and set `data-kit2000-theme="highContrast"` on the container. Kit95's legacy reset, fonts and other palettes stay in Kit95.
