# Check packed styles

Run this check once for each Kit2000, KitXP or KitVista tarball. Pass the directory created by `pnpm run verify:package --examples ../kit-apps`. The check uses Playwright from that directory's HTML example. It unpacks only the chosen kit in a temporary directory and reads its CSS and DOM modules through the package export map.

```sh
node scripts/check-packed-styles.mjs ../kit-apps --kit ../kitxp-0.1.0.tgz --all-browsers
```

Omit `--all-browsers` for Chromium alone. Set `CHROMIUM_PATH` to an installed Chromium executable if needed. The full run also needs Playwright's Firefox and WebKit.

The fixture opens a print dialog. It checks the original frame radius, caption font and size, then applies 200% CSS zoom in a 640-pixel viewport. At 320 pixels it tests touch targets of at least 44 by 44 CSS pixels, taps the number stepper, switches to the right-to-left highContrast theme and runs a separate forced-colors test. It checks the page width and whether reduced motion stops the busy indicator in every layout.

In the keyboard tests, Tab and arrow keys move focus through the tabs, button, text input, number field, steppers and grouped select. The check looks for a computed focus outline on the control or its wrapper. Review its visibility on a real device and repeat the zoom test with the browser's zoom control. The [device checklist](device-checks.md) covers screen readers and physical touch input.

The KitVista check loads the glass stylesheet separately. It checks the opt-in attribute, the browser's transparency preference and the frame after the attribute is removed. When the browser supports glass, the content pane must stay opaque.
