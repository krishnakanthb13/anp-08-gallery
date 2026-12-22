# Gallery (`anp-08-gallery`)

An Amplenote plugin that collects, lists, exports, and interactively views images embedded across your Amplenote notes — using existing image URLs without duplicating media files.

## Quick Start

1. **Bundle the plugin** from the repository root:
   ```bash
   node esbuild.js 08
   ```
   This outputs the compiled single-file plugin at `anp-08-gallery/build/gallery.compiled.js`.
2. **Install in Amplenote**: Paste or upload the contents of `build/gallery.compiled.js` into a custom plugin in your Amplenote account settings.
3. **Run an action** via the App Options palette:
   - **`List!`** — Generate a formatted Markdown gallery note (Document or Table layout, optional Header segregation).
   - **`Download!`** — Export collected images as a standalone HTML gallery, Markdown links, JSON, or RAW CSV-like text file.
   - **`Viewer!`** — Embed an interactive lightbox gallery inside a dedicated viewer note (all notes) or a single note.

## Features

- **Flexible Tag Filtering**: Filter notes by **OR** tags (each tag searched separately), **AND** tags (combined tag match), or both — with automatic deduplication.
- **Image Source Scope**: Toggle between **Amplenote-hosted images only** (`https://images.amplenote.com/...`) and **all markdown images**.
- **Header-Level Segregation (`List!`)**: Group images under the nearest H1–H3 header with duplicate-header disambiguation and deep links.
- **Multiple Export Formats (`Download!`)**:
  - **HTML Gallery** — Standalone UIkit 3.21.9 lightbox gallery with tag filter buttons (SRI-verified CDN assets, XSS-safe DOM rendering, inline SVG fallback).
  - **Markdown Links** — Ready-to-paste markdown image links.
  - **JSON** — Deduplicated structured metadata (note tags, links, timestamps, image URL, caption).
  - **RAW** — Comma-delimited flat export.
- **Interactive Embedded Viewer (`Viewer!` / `renderEmbed`)**: Browse images directly inside Amplenote with tag filtering and lightbox autoplay.
- **Audit Logging**: Automatically maintains an `Image Gallery Audit` note under `-reports/-image-gallery` recording each run.

## Configuration

The plugin manages three internal Amplenote settings automatically (do not edit manually):

| Setting Key | Purpose |
|---|---|
| `Gallery_Image_Audit_UUID [Do not Edit!]` | UUID of the `Image Gallery Audit` note |
| `Gallery_Image_Viewer_UUID [Do not Edit!]` | UUID of the `Gallery: Image Viewer` note |
| `Gallery_Image_Viewer_AllImgs [Do not Edit!]` | Stores `<mode>,<uuid>` (`1` = all notes, `2` = single note) for `renderEmbed` |

## Development & Verification

```bash
# Run unit and regression tests (7 suites, 41 tests)
$env:NODE_OPTIONS="--experimental-vm-modules"; npx jest "anp-08-gallery/test" --testEnvironment=jsdom --verbose

# Lint source files
npx eslint "anp-08-gallery/gallery.js" "anp-08-gallery/lib"

# Build compiled plugin
node esbuild.js 08
```

## Documentation

- [Code Documentation](./CODE_DOCUMENTATION.md) — Module layout, architecture, and API contracts.
- [Design Philosophy](./DESIGN_PHILOSOPHY.md) — Design principles and architectural rationale.
- [Security Audit](./SECURITY.md) — Vulnerability sweep, XSS/SRI fixes, and verification log.
- [Test Report](./test/gallery.test.md) — Jest execution summary and regression coverage.

## License

Open source — see the repository root license file for details.
