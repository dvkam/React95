import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

// Report the formatter's proposed changes for the new controls. Leave the input
// files untouched for the actual lint, format and type checks.
const paths = [
  "src/common/controlElements.ts",
  "src/common/adapters/control.ts",
  "src/common/adapters/angular.ts",
  "src/common/adapters/vue.ts",
  "src/common/adapters/solid.ts",
  "scripts/standalone-controls.ts",
  "scripts/standalone-controls.spec.ts",
  "package.json",
  "src/react.ts",
  "src/controls.css",
  "src/FilterBar/vue.ts",
  "src/FilterBar/angular.ts",
  "src/FilterBar/solid.ts",
  "src/FilterBar/svelte.ts",
  "src/VersionCompare/vue.ts",
  "src/VersionCompare/angular.ts",
  "src/VersionCompare/solid.ts",
  "src/VersionCompare/svelte.ts",
  "scripts/verify-package.mjs",
  "README.md",
  "docs/Welcome.mdx",
  "docs/Getting-Started.mdx",
  "examples/controls.md",
  "scripts/measure-controls.mjs",
  "playground/src/styles.css",
  "playground/src/syncConflicts.spec.tsx",
  "playground/src/types.ts",
  "playground/src/views/CatalogView.tsx",
  "playground/src/components/CommandPalette.tsx",
  "playground/src/App.tsx",
  "playground/src/views/ExamplesView.tsx",
  "playground/src/playground.spec.tsx",
  "src/common/adapters/react.spec.tsx",
  "examples/README.md",
  "examples/angular/angular.json",
  "examples/angular/controls/index.html",
  "examples/angular/package.json",
  "examples/angular/src/controls.css",
  "examples/angular/src/controls.ts",
  "examples/angular/tsconfig.app.json",
  "examples/html/controls/index.html",
  "examples/html/controls/main.ts",
  "examples/html/package.json",
  "examples/react/controls/index.html",
  "examples/react/controls/main.tsx",
  "examples/react/package.json",
  "examples/shared/artwork.css",
  "examples/shared/artwork.ts",
  "examples/solid/controls/index.html",
  "examples/solid/package.json",
  "examples/solid/src/controls.tsx",
  "examples/svelte/controls/index.html",
  "examples/svelte/controls/svelte.config.js",
  "examples/svelte/package.json",
  "examples/svelte/src/Artwork.svelte",
  "examples/svelte/src/controls.ts",
  "examples/vue/controls/index.html",
  "examples/vue/package.json",
  "examples/vue/src/Artwork.vue",
  "examples/vue/src/controls.ts",
  "scripts/verify-examples.mjs",
  "playground/src/components/FilterBar.tsx",
  "playground/src/components/VersionCompare.tsx",
  "src/FilterBar/FilterBar.css",
  "src/FilterBar/FilterBar.spec.tsx",
  "src/FilterBar/FilterBar.stories.tsx",
  "src/FilterBar/FilterBar.tsx",
  "src/FilterBar/dom.ts",
  "src/FilterBar/editor.ts",
  "src/FilterBar/model.ts",
  "src/VersionCompare/VersionCompare.css",
  "src/VersionCompare/VersionCompare.spec.tsx",
  "src/VersionCompare/VersionCompare.stories.tsx",
  "src/VersionCompare/VersionCompare.tsx",
  "src/VersionCompare/dom.ts",
  "src/VersionCompare/model.ts"
];
const original = new Map(paths.map(path => [path, readFileSync(path, 'utf8')]));
try {
  execFileSync('oxfmt', ['--write', ...paths], { stdio: 'inherit' });
  for (const [path, input] of original) {
    const next = readFileSync(path, 'utf8');
    if (input === next) continue;
    for (let i = 0; i < next.length; i += 2500) {
      console.log('Formatted:', JSON.stringify([path, next.slice(i, i + 2500)]));
    }
  }
} finally {
  for (const [path, input] of original) writeFileSync(path, input);
}
