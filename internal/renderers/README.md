# Renderer sources

The adapters and markup here use the original Kit95 class names in development. Each package builds in a temporary directory. The build sets the kit namespace before Vite emits JavaScript or TypeScript writes declarations. A second kit gets its own selectors, style variables, IDs, data attributes and ownership symbols.

Keep package palettes, artwork and optional CSS in the package that owns them. Shared renderers may use the private behavior modules. Only tests and stories import the Kit95 fixtures. The build excludes both.

A new selector belongs under a control class. Scope custom properties to the kit. Test an edited field, a form reset and keyboard focus with two kits on the same page before changing markup.
