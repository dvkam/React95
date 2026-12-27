import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

// Report the formatter's proposed changes for the new controls. Leave the input
// files untouched for the actual lint, format and type checks.
const paths = [
  "scripts/standalone-controls.ts",
  "scripts/standalone-controls.spec.ts",
  "package.json",
  "src/react.ts",
  "src/controls.css",
  "src/TokenField/vue.ts",
  "src/TokenField/angular.ts",
  "src/TokenField/solid.ts",
  "src/TokenField/svelte.ts",
  "src/PresenceGroup/vue.ts",
  "src/PresenceGroup/angular.ts",
  "src/PresenceGroup/solid.ts",
  "src/PresenceGroup/svelte.ts",
  "README.md",
  "docs/Welcome.mdx",
  "examples/controls.md",
  "playground/src/styles.css",
  "playground/src/shareAccess.spec.tsx",
  "playground/src/types.ts",
  "playground/src/views/CatalogView.tsx",
  "playground/src/views/ExamplesView.tsx",
  "playground/src/playground.spec.tsx",
  "src/common/adapters/react.spec.tsx",
  "examples/README.md",
  "examples/angular/src/controls.css",
  "examples/angular/src/controls.ts",
  "examples/html/controls/index.html",
  "examples/html/controls/main.ts",
  "examples/react/controls/main.tsx",
  "examples/shared/artwork.css",
  "examples/shared/people.ts",
  "examples/solid/src/controls.tsx",
  "examples/svelte/src/Artwork.svelte",
  "examples/svelte/src/controls.ts",
  "examples/vue/src/Artwork.vue",
  "examples/vue/src/controls.ts",
  "scripts/verify-examples.mjs",
  "playground/src/components/PresenceGroup.tsx",
  "playground/src/components/TokenField.tsx",
  "src/PresenceGroup/PresenceGroup.css",
  "src/PresenceGroup/PresenceGroup.spec.tsx",
  "src/PresenceGroup/PresenceGroup.stories.tsx",
  "src/PresenceGroup/PresenceGroup.tsx",
  "src/PresenceGroup/core.ts",
  "src/PresenceGroup/dom.ts",
  "src/TokenField/TokenField.css",
  "src/TokenField/TokenField.spec.tsx",
  "src/TokenField/TokenField.stories.tsx",
  "src/TokenField/TokenField.tsx",
  "src/TokenField/core.ts",
  "src/TokenField/dom.ts",
  "scripts/verify-package.mjs"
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
