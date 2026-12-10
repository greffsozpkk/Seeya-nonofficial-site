# GitHub Pages build asset retention

`_config.yml` is generated as JSON (valid YAML) by `scripts/prepare-pages-assets.js`.
It excludes obsolete content-addressed assets from the Pages artifact, without
deleting any source or generated files from Git or the working tree.

Preserved files:

- Assets referenced by current HTML, public scripts/styles/data, build manifest,
  preview pages and service workers, including transitive dependencies.
- Assets used by the previous two distinct build snapshots and their dependencies.
- Stable asset URLs, original images, data, PDF files and standalone HTML pages.

The first retention history was seeded from the manifests of `feb0b579b` and
`c0772369e`, before the SIX guide deployment. Future history is recorded in
`seeya_asset_retention.history` in `_config.yml`. Re-running the same build does
not consume a history slot. An old asset becomes publishable again automatically
if a current page references it (including a rollback).

`publish-renewal.js` regenerates the configuration after all public/preview pages
and diary service workers have been written. Both build workflows commit it and
check that it is current. A projected payload over 950 MiB stops publication.

Validation:

```sh
node scripts/check-pages-assets.js
node scripts/prepare-pages-assets.js --check
node scripts/check-renewal-public.js
```

Use `node scripts/prepare-pages-assets.js` after standalone page edits. Keep the
configuration in JSON syntax; do not edit the generated hashed-asset exclusions
manually. Other configuration keys and non-hashed exclusion entries are preserved.

Very old cached HTML outside the retained builds may need a page refresh. Existing
diary/game data in browser storage is unaffected. Offline diary files already
cached by its service worker remain in that browser's cache.
