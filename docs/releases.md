# Build one kit for release

Use Node 26 and pnpm 12 at the workspace root. Choose one package and set its version in its own `package.json`. Leave the other versions alone. A change to shared source needs tests across the affected kits even when only one kit will ship.

```sh
pnpm install --frozen-lockfile
pnpm run pack:kit kitxp ../candidates
```

The command accepts `kit95`, `kitxp`, `kit2000` or `kitvista`. It builds only the selected kit, packs it in a temporary directory, then checks the archive before writing anything to the destination. Choose an output directory outside every kit's `dist` folder. Use a system temporary directory outside the checkout so an undeclared package cannot resolve through a parent directory.

The [packer](../scripts/pack-kit.mjs) checks the manifest, static export targets and server rendering. For Kit95 it also verifies the [frozen API](kit95-freeze.md). Six temporary consumers type-check and load the public modules with the selected framework peers. The plain JavaScript consumer has no framework.

At version 0.1.0, this example creates `kitxp-0.1.0.tgz` and `kitxp-0.1.0.tgz.sha256`. The checksum names the archive relative to the output directory. You can repeat the command if both files match. It refuses to replace a different archive or checksum. Use a fresh directory for an experimental rebuild. The command neither publishes a package nor creates a Git tag.

```sh
cd ../candidates
sha256sum -c kitxp-0.1.0.tgz.sha256
```

## Check all four kits

Use this check for shared code, packaging or workspace changes. It works locally when GitHub Actions is off. Start in the repository root with a new directory for the example apps. The first install can download dependencies. Set `CHROMIUM_PATH` to your installed Chromium executable. The full run also needs Playwright's Firefox and WebKit browsers.

```sh
pnpm run pack:kit kit95 ../candidates
pnpm run pack:kit kitxp ../candidates
pnpm run pack:kit kit2000 ../candidates
pnpm run pack:kit kitvista ../candidates
pnpm run verify:package --examples ../kit-apps
pnpm run check:kits ../kit-apps ../candidates --all-browsers
```

The last command reads each version from its own manifest. It verifies all four checksums and compares each Kit95 installation with the archive before starting the browsers. If an example still uses older files, create a fresh example directory. Always pack from the checkout you intend to test. The check cannot detect a matching set of archives and apps that all predate your changes.

Run `check:kits` without `--all-browsers` for a Chromium pass. The command prints timings for each check and stops on failure. It covers the API, mixed forms, standalone and combined CSS, nested palettes, keyboard and form behavior, React hydration and the five other server integrations. Run the separate caption, device and transfer checks below before release.

The [0.1.0 test report](workspace-checks.md) lists the versions, browser checks, keyboard measurements and remaining device tests for the four candidates. For changes to captions, [compare the packed CSS with the reference captures](visual-fidelity.md#reproduce-the-comparison). For Tabs, Checkbox, Radio, Slider or Button changes, [measure the rendered controls](control-fidelity.md#repeat-the-measurements).

## Check a candidate

Return to the workspace root. Run the local checks below. Keep the candidate tarball and its digest together.

```sh
pnpm run lint
pnpm run format:check
pnpm run typescript
pnpm run test:ci
```

1. **Check the imports.** Compare an additional kit with the frozen Kit95 package using [the API check](../internal/contracts/README.md#all-34-families). Check every affected kit if the public contract, build, shared source or lockfile changed.
2. **Exercise the adapters.** Follow the [packed app checks](../examples/README.md#release-checks) for Kit95. For another kit, pass its archive to the [gallery, hydration and server host checks](../internal/contracts/README.md#all-34-families). Use Chromium, Firefox and WebKit. Confirm the tarball matches the candidate before relying on an existing app install.
3. **Load the kits together.** Test [mixed forms](../internal/contracts/), [nested themes](packed-styles.md) and [caption contrast](caption-contrast.md). Inspect the [Explorer](../apps/explorer/) and the [transfer budgets](explorer-transfer.md) after changes to the site. Keep the [consumer measurements](kit-transfer.md) separate.
4. **Check Windows rendering.** [Record the actual fonts and display scale](windows-checks.md). Compare normal and focused controls with a reviewed baseline for that machine.
5. **Review accessibility.** Record the results of the [device checklist](device-checks.md). List any missing devices and assistive technologies in the release notes. Do not mark an untested device as passed.
6. **Review the archive.** Check the included license, authorship, artwork, generated code and source maps. Confirm the registry name, publisher permissions and rights to the name. Verify the checksum against the reviewed bytes before distributing them.

## Release and recovery

The repo is public. The root, build tools, Explorer and internal packages stay private in pnpm. Only the four library packages have release versions. Registry publication requires a separate release decision.

Record the package, version, commit, digest and tested peer versions for each release. Keep a copy of the previous approved archive. If a candidate fails, keep using the last approved version. If a published version fails, point consumers to that version's last working predecessor and issue a new patch version after repeating the checks. Never replace the reviewed archive under an existing version.
