# Gallery (`anp-08-gallery`)

An Amplenote plugin that collects, caches, lists, exports, and interactively views images embedded across your Amplenote notes — using existing image URLs without duplicating media files.

## Quick Start

1. **Bundle the plugin** from the repository root:
   ```bash
   node esbuild.js 08
   ```
   Outputs the self-contained compiled plugin at `anp-08-gallery/build/gallery.compiled.js`.
2. **Install in Amplenote**: Paste or upload `build/gallery.compiled.js` into a custom plugin note in Amplenote.
3. **Launch from Quick Open (`Ctrl+O` / `Cmd+O`) or Note Menu**:
   - **`Gallery (Full Screen)`** — Opens the responsive full-screen gallery dashboard with tag tree and lightbox.
   - **`Open Images in Gallery`** (`noteOption`) — Opens Full Screen Viewer scoped to the active note.
   - **`List!`** — Creates a summary-enriched Markdown gallery note (with optional checkbox to open filtered results directly in Full Screen Viewer).
   - **`Download!`** — Exports images as zero-CDN standalone HTML, Markdown, JSON, or RFC 4180 / CWE-1236-safe CSV.

## Features

- **Responsive Full Screen Viewer**: Uses native `app.openEmbed` with narrow-screen breakpoints (`≤ 760px` slide-over tag drawer + bottom-sheet lightbox info, `≤ 560px` 2-column grid, `≤ 340px` single-column stack).
- **Zero-CDN, 100% Offline HTML Engine**: Pure vanilla CSS Grid + JS lightbox (~15 KB UI template, no UIkit CDN), instant load, zero external script failures.
- **Native-Aspect Masonry & Smooth Loading**: CSS masonry columns display images at their natural aspect ratios with shimmer skeletons, smooth `opacity` fade-in, staggered entrance, and `prefers-reduced-motion` support.
- **8 Cycling Themes (4 Light + 4 Dark)**: `light`, `sepia`, `matcha`, `nord-light`, `midnight`, `nord`, `dracula`, `emerald` with `T` keyboard shortcut, `localStorage` persistence, and theme-aware custom thin scrollbars.
- **Hierarchical Collapsible Tag Tree**: Left sidebar parses `/` nested tags with image counts, **All Images**, **Untagged**, live tag search, and **OR / AND** toggle.
- **On-Demand Spyglass Search & Shortcuts Modal**: Click the spyglass icon (or press **`/`** / **`Ctrl+F`**) to reveal a second-row search bar (`Esc` clears, second `Esc` closes). Press **`?`** / **`H`** for the built-in About & Shortcuts modal.
- **View / Hide Controls**: Toggle the tag sidebar, card captions, hide/restore individual images (`Hidden (N)`), and show/hide broken images (`Broken (N)`, hidden by default).
- **Load & Export Visible On-Screen Images**: `IntersectionObserver` lazy-loading + **Lazy On / Load All** toggle + client-side exports for **On-Screen Visible** (HTML, JSON, CSV, Markdown) with zero backend calls.
- **Cloud & Globe Source Icons**: Inline SVG cloud (Amplenote-hosted) and globe (external) icons on cards, header filter buttons, and lightbox info panel.
- **Persistent Caching & Offline Handling**: Tiered in-memory + `localStorage` cache with **Refresh** button and last-refreshed timestamp, plus graceful offline banner when `navigator.onLine` is false.
- **Minimal Broken-Image Icons**: Failed images (in grid, lightbox, and filmstrip) stop spinning immediately and render as compact inline SVG icons with tooltips and a **Retry** button.
- **Upgraded Lightbox**: Zoom (`+`/`-`/wheel/double-click), pan, keyboard navigation (`←`/`→`, `Space` slideshow, `I` info drawer, `Esc` close), rich metadata panel, Copy URL, Open Note, Hide Image, and bottom filmstrip bar.
- **Blank Missing Captions**: Images without captions leave the caption row hidden instead of showing placeholder text.
- **Fixed Independent Scrolling**: Full-height `100vh` flex shell with independent scrollable tag tree and gallery pane (`overscroll-behavior: contain`).

## Configuration (Consolidated: 3 → 1 Setting)

Only **1** setting is required (the legacy viewer UUID and mode settings are obsolete):

| Setting Key | Purpose |
|---|---|
| `Gallery_Image_Audit_UUID [Do not Edit!]` | UUID of the `Image Gallery Audit` note under `-reports/-image-gallery` |

## Development & Verification

```bash
# Run unit and regression tests (7 suites, 51 tests)
$env:NODE_OPTIONS="--experimental-vm-modules"; npx jest "anp-08-gallery/test" --testEnvironment=jsdom --verbose

# Lint source files (0 errors, 0 warnings)
npx eslint "anp-08-gallery/gallery.js" "anp-08-gallery/lib"

# Build compiled plugin
node esbuild.js 08
```

## Documentation

- [Code Documentation](./CODE_DOCUMENTATION.md) — Architecture and module map.
- [Design Philosophy](./DESIGN_PHILOSOPHY.md) — Core design principles.
- [Security Audit](./SECURITY.md) — XSS, SRI, and CSV formula-injection hardening log.
- [Test Report](./test/gallery.test.md) — Jest execution summary and regression coverage.

## License

Open source — see the repository root license file for details.
