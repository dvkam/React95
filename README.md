<h1 align="center">React95</h1>

<p align="center">
  Fork of <a href="https://github.com/react95-io/React95">react95-io/React95</a> at version <code>0.1.0</code>. This fork is not published to npm.
</p>

<p align="center">
  Fork workflow:
  <a href="https://github.com/dvkam/React95/actions/workflows/ci.yml"><img src="https://github.com/dvkam/React95/actions/workflows/ci.yml/badge.svg" alt="Fork CI workflow status" /></a>
</p>

<p align="center">
  Upstream <code>react95</code> npm package:
  <a href="https://www.npmjs.com/package/react95"><img src="https://flat.badgen.net/npm/dt/react95" alt="Upstream npm downloads" /></a>
  <a href="https://www.npmjs.com/package/react95"><img src="https://flat.badgen.net/npm/v/react95" alt="Upstream npm version" /></a>
  <a href="https://www.npmjs.com/package/react95"><img src="https://flat.badgen.net/npm/license/react95" alt="Upstream npm license" /></a>
  <a href="https://twitter.com/intent/follow?screen_name=react95_io"><img src="https://img.shields.io/twitter/follow/react95_io" alt="Upstream Twitter" /></a>
</p>
<h3 align="center">
  <a href="https://storybook.react95.io/?path=/story/window--default">Components</a> -
  <a href="https://coins95.web.app/">Demo app</a> -
  <a href="https://github.com/react95-io/react95-native">React Native</a> -
  <a href="https://join.slack.com/t/react95/shared_invite/enQtOTA1NzEyNjAyNTc4LWYxZjU3NWRiMWJlMGJiMjhkNzE2MDA3ZmZjZDc1YmY0ODdlZjMwZDA1NWJiYWExYmY1NTJmNmE4OWVjNWFhMTE">Slack</a>
</h3>
<p align="center">
  <b>Refreshed</b> Windows95 UI components for your modern React apps. <br /> Built with styled-components 💅</p>

![hero](https://user-images.githubusercontent.com/28541613/81947711-28b05580-9601-11ea-964a-c3a6de998496.png)

## Getting Started

This fork at `dvkam/React95` version `0.1.0` is not published to npm. Consumers of the root React entry must install `react`, `react-dom`, and `styled-components` explicitly because those peer dependencies are optional so CSS-only consumers do not install them. The commands below install the published upstream `react95` package with its React peer dependencies:

```sh
# pnpm
$ pnpm add react95 react react-dom styled-components

# npm
$ npm install react95 react react-dom styled-components
```

### Framework-neutral CSS themes

Non-React consumers (Vue, Angular, or plain HTML) can install only `react95` without `react`, `react-dom`, or `styled-components` and import the static theme stylesheets directly:

```js
import 'react95/themes/original.css';
// Or load all 59 themes and switch with data-react95-theme="<name>":
import 'react95/themes/all.css';
```

Every theme defines 30 `--react95-*` custom properties (for example `var(--react95-material)` and `var(--react95-material-text)`).

To apply the same global CSS reset without React or `styled-components`, import the opt-in reset stylesheet before your component styles:

```js
import 'react95/reset.css';
```

In plain HTML, link `dist/reset.css` before the theme and component stylesheets.

### Vue example and standalone styles

Vue 3 and other non-React apps can import the opt-in reset, standalone component stylesheets, and keyboard helper directly without installing `react`, `react-dom`, or `styled-components`:

```js
import 'react95/reset.css'; // optional
import 'react95/themes/all.css';
import 'react95/anchor.css';
import 'react95/button.css';
import 'react95/checkbox.css';
import 'react95/groupbox.css';
import 'react95/tabs.css';
import { handleTabKeyDown } from 'react95/tabs/keyboard';
```

See [`examples/vue`](./examples/vue/README.md) for a working Vue 3.5 and Vite 8 app that switches themes with `data-react95-theme` and wires `handleTabKeyDown` to multi-row tabs.

### Angular standalone CSS example

Angular 22 apps can import the opt-in reset, themes, standalone component stylesheets, fonts, and the Tabs keyboard helper without installing `react`, `react-dom`, or `styled-components`:

```css
@import 'react95/reset.css'; /* optional */
@import 'react95/themes/all.css';
@import 'react95/anchor.css';
@import 'react95/button.css';
@import 'react95/checkbox.css';
@import 'react95/groupbox.css';
@import 'react95/tabs.css';
```

See [`examples/angular`](./examples/angular/README.md) for a working Angular 22 zoneless standalone app that switches themes with `data-react95-theme` and wires `handleTabKeyDown` from `react95/tabs/keyboard` to multi-row tabs.

### Tabs in this fork

Existing imports from `react95` still use `ThemeProvider`. React 19 adds the shared stylesheet once, so these consumers need no CSS imports.

To use Tabs without styled-components, import from `react95/tabs` and load both stylesheets. For a custom theme, apply `themeToCssVariables(theme)` to a parent element's `style` instead of importing a theme stylesheet.

```jsx
import { useState } from 'react';
import { Tab, TabBody, Tabs } from 'react95/tabs';
import 'react95/themes/original.css';
import 'react95/tabs.css';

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
  class="react95-tabs"
  id="options"
  role="tablist"
  aria-label="Settings"
  data-multi-row="true"
>
  <div class="react95-tab-row" data-row-index="1">
    <button
      type="button"
      class="react95-tab"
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
      class="react95-tab"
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
  <div class="react95-tab-row" data-row-index="0">
    <button
      type="button"
      class="react95-tab"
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
      class="react95-tab"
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
  class="react95-tab-body"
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

Bundlers can import `handleTabKeyDown` from `react95/tabs/keyboard` without React. Keep `data-row-index` stable when moving rows. React handles this for you when you set `rows` above one.

### GroupBox in this fork

When `GroupBox` renders its default native `<fieldset>` with `disabled`, it sets the native `disabled` attribute alongside `aria-disabled="true"` and `data-disabled`. Descendant form controls outside the first `<legend>` become non-interactive and are excluded from form submission. Controls placed inside `label` remain inside the first `<legend>`, so an interactive `Checkbox` in the legend can still re-enable the group. Earlier versions applied only visual disabled styling. Pass `aria-disabled="true"` without `disabled` if you need visual disabled styling without disabling descendant controls.

### Other React components

Apply style reset, wrap your app with ThemeProvider with theme of your choice... and you are ready to go! 🚀

```jsx
import React from 'react';
import { createGlobalStyle, ThemeProvider } from 'styled-components';

import { MenuList, MenuListItem, Separator, styleReset } from 'react95';
// pick a theme of your choice
import original from 'react95/dist/themes/original';
// original Windows95 font (optionally)
import ms_sans_serif from 'react95/dist/fonts/ms_sans_serif.woff2';
import ms_sans_serif_bold from 'react95/dist/fonts/ms_sans_serif_bold.woff2';

const GlobalStyles = createGlobalStyle`
  ${styleReset}
  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${ms_sans_serif}') format('woff2');
    font-weight: 400;
    font-style: normal
  }
  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${ms_sans_serif_bold}') format('woff2');
    font-weight: bold;
    font-style: normal
  }
  body {
    font-family: 'ms_sans_serif';
  }
`;

const App = () => (
  <div>
    <GlobalStyles />
    <ThemeProvider theme={original}>
      <MenuList>
        <MenuListItem>🎤 Sing</MenuListItem>
        <MenuListItem>💃🏻 Dance</MenuListItem>
        <Separator />
        <MenuListItem disabled>😴 Sleep</MenuListItem>
      </MenuList>
    </ThemeProvider>
  </div>
);

export default App;
```

### Submit your project

Apps built with React95 will be featured on the official React95 [website](https://react95.io) 🤟🏻

### Contributing

Any help from UI / UX designers would be EXTREMELY appreciated. The challenge is to come up with new component designs / layouts that are broadly used in modern UIs, that weren't present back in 95.

If you want to help with this fork, [open a pull request](https://github.com/dvkam/React95/pulls). The GitHub issue tracker is disabled on this fork repository.
