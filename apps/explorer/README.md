# Kit Explorer

Compare the same control in Kit95, Kit2000, KitXP and KitVista. Each kit has 34 examples in plain HTML and JavaScript, React, Vue, Solid, Svelte and Angular. The examples use the public imports in the four tarballs.

## Build the site

Use Node 26 and pnpm 12 at the workspace root. Choose a new directory outside the checkout for the six example apps. The first install downloads their frameworks.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run verify:package --examples ../kit-apps
pnpm --dir packages/kitxp pack --out ../../../kitxp.tgz
pnpm --dir packages/kit2000 pack --out ../../../kit2000.tgz
pnpm --dir packages/kitvista pack --out ../../../kitvista.tgz
pnpm run build:explorer ../kit-apps ../kitxp.tgz ../kit2000.tgz ../kitvista.tgz
pnpm run preview:playground
```

Open `/kits/index.html` at the local address Vite prints. The HTML print example runs first. Press Print to see the selected paper size and number of copies. No data leaves the page.

Use the following command in place of `build:explorer` to build the Kit95 [workbench](../../playground/README.md) and Kit Explorer together. It rebuilds `playground-dist`. The Compare kits link in Framework adapters opens the current component and framework.

```sh
node scripts/build-adapter-playground.mjs ../kit-apps ../kitxp.tgz ../kit2000.tgz ../kitvista.tgz
```

Deploy the contents of `playground-dist/kits` together. Refresh cached copies of `app.js` and the comparison JSON at the same time. An older script cannot restore the CSS prefixes in the new comparison files. See [transfer measurements](../../docs/explorer-transfer.md).

## Share an example

Pick a component and a framework. The address includes the kit selection and contrast setting. For example, `/kits/index.html#tabs/vue/kitxp/contrast` opens KitXP Tabs in Vue with high contrast. Use Code to copy the module, host HTML and CSS. Svelte also needs the entry that mounts the component. Use the same build tools as the [example app](../../examples/) for your framework.

To try the image comparison slider, open `/kits/index.html#version-compare/html/all`. Each kit shows two revisions of the same ticket. Drag the divider or focus the slider and use the arrow keys. Choose Equal split to reset it.

With focus outside a preview, press `/` to find a component on desktop. The list filters as you type. After you pause, a screen reader should announce the result count. Enter opens the first result. If you use an input method editor, finish composing the text first. On a narrow screen, use the Component menu. Tab moves through each named preview. Escape closes a dialog. Expand keeps the selected kit's edits. Changing the component or framework starts a new example.

## Accessibility

Open Guide to change focus outlines, motion and where a new tab starts reading. The workbench, Quick reference and Explorer share these settings in the same browser and origin. If the browser blocks storage, changes still apply to this page. Your system's reduced motion setting takes precedence.

Use High contrast to switch the palette. The current example keeps its edits. Use Code, then Open example in a new tab to check a control without the surrounding toolbar. By default the link targets the main landmark, including in high contrast. To test reading from the top of a document, clear Start new tabs at the live example.

The Guide links to the [historical comparisons](../../docs/visual-fidelity.md), [Windows display checks](../../docs/windows-checks.md) and [device checklist](../../docs/device-checks.md). For VersionCompare, use the [keyboard sequence](../../docs/device-checks.md#move-between-versioncompare-previews) to check focus and speech in each frame.

## What loads

Each comparison runs in four separate documents. The browser requests one file with the four examples for the chosen adapter and family. The build groups similar script and CSS sections in blocks of 16,384 JavaScript code units so gzip can reuse text within its 32 KiB history. Each frame assembles its own code. The check compares that code and CSS with the four standalone files.

A direct link to one kit requests only that example, its styles and its framework. The plain JavaScript example has no framework. Framework examples share a cached runtime across families. The comparison page remembers the two most recent sets of examples. Opening Code fetches the source on demand.

The site uses only the examples built from local packages. Keep `LICENSES.txt` beside the site files when you distribute a build. Serve trusted builds over HTTP. The comparison frames run the generated scripts with the site's origin.

## Check the build

Set `CHROMIUM_PATH` to an installed Chromium executable if needed. Install the matching Playwright Firefox and WebKit browsers for the full check.

```sh
pnpm run check:explorer ../kit-apps --all-browsers --sources
pnpm run check:explorer ../kit-apps --measure
pnpm run check:explorer ../kit-apps --measure --brotli
```

The first command opens 816 examples per browser and checks the print forms, source viewer, keyboard navigation, history, accessibility settings and narrow layout. The `--sources` flag also checks the files offered in every Code dialog against the compiled example. Omit it for a faster pass. Add `--quick` for Window, NumberInput, PresenceGroup and DatePicker. The [theme checks](../../docs/packed-styles.md) use the kits on a single page without frame isolation.

The measurement starts a fresh browser context for each integration and view. It opens Window, then DatePicker, then Window again. Run the same command after a change and compare the same route. Each JSON line reports compressed response bytes and the total HTTP bytes sent and received, including headers. These numbers exclude transport overhead. See [measurements and budgets](../../docs/explorer-transfer.md).
