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

### Tabs in this fork

Import both stylesheets even if you already use `ThemeProvider`. Tabs now reads CSS variables instead of the provider. For a custom theme, apply `themeToCssVariables(theme)` to a parent element's `style` instead of importing a theme stylesheet.

The `react95/tabs` entry only needs React. The root entry still exports the same components.

```jsx
import { useState } from 'react';
import { Tab, TabBody, Tabs } from 'react95/tabs';
import 'react95/themes/original.css';
import 'react95/tabs.css';

function Settings() {
  const [selected, setSelected] = useState('display');
  return (
    <>
      <Tabs aria-label="Settings" value={selected} onChange={setSelected}>
        <Tab type="button" id="display" value="display" aria-controls="settings">Display</Tab>
        <Tab type="button" id="mouse" value="mouse" aria-controls="settings">Mouse</Tab>
      </Tabs>
      <TabBody id="settings" role="tabpanel" aria-labelledby={selected}>
        {selected === 'display' ? 'Resolution' : 'Pointer speed'}
      </TabBody>
    </>
  );
}
```

For plain HTML, serve both CSS files from the build. Native buttons handle Enter and Space. Your code updates the selection and panel content.

```html
<link rel="stylesheet" href="dist/themes/original.css">
<link rel="stylesheet" href="dist/tabs.css">
<div class="react95-tabs" role="tablist" aria-label="Settings">
  <div class="react95-tab-row">
    <button type="button" class="react95-tab" role="tab" id="display" aria-controls="settings" aria-selected="true">Display</button>
    <button type="button" class="react95-tab" role="tab" id="mouse" aria-controls="settings" aria-selected="false">Mouse</button>
  </div>
</div>
<div class="react95-tab-body" id="settings" role="tabpanel" aria-labelledby="display">Resolution</div>
<script>
  const panel = document.getElementById('settings');
  const tabs = document.querySelectorAll('[role="tab"][aria-controls="settings"]');
  for (const tab of tabs) {
    tab.onclick = () => {
      for (const item of tabs) item.setAttribute('aria-selected', String(item === tab));
      panel.setAttribute('aria-labelledby', tab.id);
      panel.textContent = tab.id === 'display' ? 'Resolution' : 'Pointer speed';
    };
  }
</script>
```

For multiple rows, set `data-multi-row="true"` on the tablist and move the selected row to the end. React handles this when you set `rows` above one.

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
