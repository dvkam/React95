# Check packed styles

Run this check once for each Kit2000, KitXP or KitVista tarball. Pass the directory created by `pnpm run verify:package --examples ../kit-apps`. The check uses Playwright from that directory's HTML example. It unpacks only the chosen kit in a temporary directory and reads its CSS and DOM modules through the package export map.

```sh
node scripts/check-packed-styles.mjs ../kit-apps --kit ../kitxp-0.1.0.tgz --all-browsers
```

Omit `--all-browsers` for Chromium alone. Set `CHROMIUM_PATH` to an installed Chromium executable if needed. The full run also needs Playwright's Firefox and WebKit.

The fixture opens a print dialog. It checks the original frame radius, caption font and size, then applies 200% CSS zoom in a 640-pixel viewport. At 320 pixels it tests touch targets of at least 44 by 44 CSS pixels, taps the number stepper, switches to the right-to-left highContrast theme and runs a separate forced-colors test. It checks the page width and whether reduced motion stops the busy indicator in every layout.

In the keyboard tests, Tab and arrow keys move focus through the tabs, button, text input, number field, steppers and grouped select. The check looks for a computed focus outline on the control or its wrapper. Review its visibility on a real device and repeat the zoom test with the browser's zoom control. The [device checklist](device-checks.md) covers screen readers and physical touch input.

The KitVista check loads the glass stylesheet separately. It checks the opt-in attribute, the browser's transparency preference and the frame after the attribute is removed. When the browser supports glass, the content pane must stay opaque.

## Loading several kits on one page

Import each kit's theme and either its individual component stylesheets or its aggregate `controls.css`. Omit `kit95/reset.css` on mixed pages. This optional reset applies to the whole document. For example, it sets the body line height and can make another kit's AppBar taller.

The [standalone and combined style check](../internal/contracts/README.md#compare-standalone-and-combined-styles) tests both import orders in both themes with fine and coarse pointers. It also checks the position of the thumb on each slider, including the one inside VersionCompare. A menu in a portal needs its own theme container. Give PresenceGroup a host whose width follows its container. A shrink-to-fit host can resize every time the roster replaces a name with an overflow button.

## Nested themes

Use a theme container for each kit. Kit95 inherits the font from its parent. When a Kit95 window sits inside an XP or Vista panel, set the font on the inner container. Choose a font available in your application.

```css
[data-kit95-theme] {
  font-family: 'MS Sans Serif', Arial, sans-serif;
}
```

Check a window, its title and its controls in each outer and inner theme. The check compares a nested control with its standalone styles in both stylesheet orders. It includes the optional glass stylesheet.

```sh
node scripts/check-nesting.mjs ../kit-apps \
  --archive ../kit95.tgz --archive ../kitxp.tgz \
  --archive ../kit2000.tgz --archive ../kitvista.tgz --all-browsers
```

Kit95 has 59 themes. Each of the other three kits has two. The full run checks 4,225 pairs per stylesheet order in each browser. Add `--two-palettes` to check only original and high contrast. Use `--no-font` to reproduce the inheritance issue.

[Check the caption contrast and size](caption-contrast.md) for all four kits. Compare the styles with [archived Windows dialogs](visual-fidelity.md).
