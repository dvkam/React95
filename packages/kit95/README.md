# Kit95

Kit95 supplies Windows 95 styles for 34 component families. Use it with plain JavaScript or TypeScript, React, Vue, Angular, Solid or Svelte. Each integration uses the same CSS.

```ts
import 'kit95/themes/original.css';
import 'kit95/button.css';
import { mountButton } from 'kit95/button/dom';

const host = document.createElement('div');
host.dataset.kit95Theme = 'original';
document.body.append(host);
const button = mountButton(host, { children: 'OK' });
```

Call `button.destroy()` when you remove the host. See the [component guide](https://github.com/dvkam/React95/blob/master/examples/controls.md) for framework examples and [the README](https://github.com/dvkam/React95#readme) for installation.

## Font credits

The JavaScript, declarations and styles use the [MIT license](https://github.com/dvkam/React95/blob/master/LICENSE). The bundled web fonts have their own license.

The FontStruct user "lou" created [MS Sans Serif](https://fontstruct.com/fontstructions/show/1384746) and [MS Sans Serif Bold](https://fontstruct.com/fontstructions/show/1384862) under the [Creative Commons Attribution-ShareAlike 3.0 license](https://creativecommons.org/licenses/by-sa/3.0/). Kit95 includes web conversions of these fonts in WOFF and WOFF2 format under the same license. Keep these credits and license links with the fonts when you distribute them.
