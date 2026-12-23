# Gallery Plugin (`anp-08-gallery`)

An Amplenote plugin that collects, caches, lists, exports, and interactively views images embedded across your Amplenote notes — using existing image URLs without duplicating media files.

- **Install from Amplenote Marketplace:** https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf
- **Video Walkthrough (YouTube):** https://youtu.be/lGPqp_AKZe4

## Installation

> **Recommended:** Install directly from the [Amplenote Plugin Marketplace](https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf). Use the manual steps below only if self-hosting or testing a custom build.

1. **Bundle the plugin** from the repository root (if not already built):
   ```bash
   node esbuild.js 08
   ```
   Outputs the self-contained compiled plugin at `anp-08-gallery/build/gallery.compiled.js` (`154,348` bytes).
2. **Create a Plugin Note**: Create a new note in Amplenote (e.g., named `Gallery Plugin`).
3. **Setup Metadata Table**: At the very top of the note, add the table below.
4. **Add Settings**: Keep the single `setting` row for the audit note UUID (the legacy viewer UUID and mode settings are obsolete).
5. **Insert Code Block**: Below the table, create a single JavaScript code block (` ```javascript `).
6. **Paste Compiled Code**: Copy the full contents of `anp-08-gallery/build/gallery.compiled.js` and paste it inside that code block.
7. **Activate**: Go to **Account Settings → Plugins** and select the note you just created.

### Plugin Note Metadata & Settings Table

| Field | Value |
| :--- | :--- |
| `name` | Gallery |
| `description` | Collect, cache, list, export, and interactively view images embedded across your Amplenote notes. |
| `icon` | `collections` |
| `setting` | `Gallery_Image_Audit_UUID [Do not Edit!]` |

## Usage

Launch commands from **Quick Open (`Ctrl+O` / `Cmd+O`)** or a note's **More Actions** menu:

| Entry Point | Command | Purpose |
| :--- | :--- | :--- |
| `appOption` | **`Viewer! (Full Screen)`** | Opens the responsive full-screen gallery dashboard with tag tree, search, themes, favorites/hidden filters, and lightbox. |
| `appOption` | **`List!`** | Creates a summary-enriched Markdown gallery note (`-reports/-image-gallery`) in Document or Table format, with optional header segregation and optional Full Screen Viewer launch. |
| `appOption` | **`Download!`** | Exports images as zero-CDN standalone HTML (with inline SVG favicon), or note-grouped Markdown, JSON, and RFC 4180 / CWE-1236-safe CSV. Leave both Tag fields empty to include all notes. |
| `noteOption` | **`Open Images in Gallery`** | Opens the Full Screen Viewer scoped to the active note. |
| `renderEmbed` | *(internal)* | Cache-first interactive HTML gallery embed loaded by `Viewer! (Full Screen)` and `Open Images in Gallery`. |
| `onEmbedCall` | `refresh`, `clearCache`, `openNote` | RPC bridge invoked by the interactive viewer to rescan/cache notes, clear the stored index (preserving preferences/favorites/hidden), or navigate to a source note. |

*Note: This plugin does not register any `replaceText` triggers.*

## Features

- **Responsive Full Screen Viewer**: Uses native `app.openEmbed` with narrow-screen breakpoints (`≤ 760px` slide-over tag drawer + bottom-sheet lightbox info, `≤ 560px` 2-column grid, `≤ 340px` single-column stack).
- **Zero-CDN, 100% Offline HTML Engine**: Pure vanilla CSS/JS (no UIkit CDN), instant load, zero external script failures. The viewer renders cards in chunks (60 at a time via a scroll sentinel) with pooled/reused card elements so large galleries stay responsive.
- **Natural-Aspect Flex Masonry (Zero-Jump Loading)**: JS flex columns (`.masonry-col`) keep tall, wide, and small images at their natural aspect ratios (`1:1` native resolution for small images — no upscaling or boxy fixed frames) **without** CSS multi-column rebalancing flicker. Images fade in smoothly with a `settled` guard and zero shimmer flash on cached images.
- **Consistent Inline SVG Icons**: Lucide-style `currentColor` inline SVGs across the toolbar, search/modal controls, empty state, card actions, and the lightbox info-panel buttons (zero CDN, zero `innerHTML`).
- **Favorites & Hidden Images (Local Browser Storage)**: Star any image from its card or lightbox and filter via **Favorites (N)**, alongside **Hidden (N)** and **Broken (N)** (hidden by default with Retry). Favorites (`ANP_Gallery_Favorites_v1`) and Hidden (`ANP_Gallery_Hidden_v1`) are keyed by `noteUuid|src` (legacy bare-URL entries migrate on load) and stored in browser `localStorage` **separately** from the gallery cache (`ANP_Gallery_Cache_v1`) and display prefs (`ANP_Gallery_Prefs_v1`), so both survive **Refresh** and **Clear Cache** (local to the browser/device, not stored in Amplenote settings).
- **8 Cycling Themes (4 Light + 4 Dark)**: `light`, `sepia`, `matcha`, `nord-light`, `midnight`, `nord`, `dracula`, `emerald` with `T` keyboard shortcut, `localStorage` persistence, instant transition-free theme switching, and container-scoped theme-aware thin scrollbars.
- **Hierarchical Collapsible Tag Tree**: Left sidebar parses `/` nested tags with image counts, **All Images**, **Untagged**, live tag search, and **`FREE` / `OR` / `AND`** toggle (**`FREE`** default = single-select, disabling multi-tag combining).
- **On-Demand Spyglass Search & Shortcuts Modal**: Click the spyglass icon (or press **`/`** / **`Ctrl+F`**) to reveal a second-row search bar (`Esc` clears, second `Esc` closes). Press **`?`** / **`H`** for the built-in About & Shortcuts modal.
- **View / Hide Controls**: Toggle the tag sidebar, card captions (and metadata row), **Favorites (N)** filter, hide/restore individual images (`Hidden (N)`), and show/hide broken images (`Broken (N)`, hidden by default).
- **Consistent Client-Side Export Scope & Note-Grouped Formats**: The **Export** dropdown includes an **Export Scope** toggle (`All Filtered (N)` default | `In View (M)`) with live counts applied consistently across all 4 formats (**HTML** with inline SVG favicon, note-grouped **JSON**, note-grouped **CSV**, and note-grouped **Markdown** with `## [Note Name](url)` headers and tag summaries). **`Download!`** produces the same structured outputs and defaults to all notes when both Tag fields are left empty.
- **Standardized Timestamps**: Refresh pills, status popups, and note created/updated dates use `DD MMM YYYY - HH:MM:SS AM/PM` (e.g., `23 Dec 2026 - 12:50:49 PM`).
- **Accessible & Crisp UI**: Toolbar hairline grouping (`.toolbar-sep`), 2-line clamped captions, floating Scroll-to-Top button, keyboard `:focus-visible` rings, `:focus-within` card action reveal, `tabular-nums` counters, and organized two-group footer (status + count pill on left, last-refreshed pill + link on right).
- **Clean Card Layout & Source Icons**: Inline SVG cloud (Amplenote-hosted) and globe (external) icons appear in the bottom-right of each card's metadata row beside the note name (no corner overlay on the image itself), as well as in the header filter buttons and lightbox info panel.
- **Persistent Metadata Caching, Load/Refresh Status Popup & Offline Handling**: Clicking **↻ Refresh** rescans notes and caches **links and metadata only** (`ANP_Gallery_Cache_v1` in-memory + `localStorage`) — it does **not** download or store image files. **Clear Cache** removes only the stored index (display preferences and favorites/hidden state are kept) so the next open rescans. Whenever refreshing, scanning on first load, or loading from cache, a status popup explains that the process depends on your system speed and number of notes in Amplenote; **Close**, `X`, `Esc`, and backdrop clicks stay locked during an active refresh and become closable once loading/refresh completes (or errors). Standalone HTML exports omit the popup. Image pixels are fetched directly by browser `<img>` tags on view (`Lazy On` via `IntersectionObserver` with a `120px` margin, or `Load All`), so when offline you still get the cached index/metadata immediately while images display only if already in your browser's HTTP cache; broken images self-heal on reconnect.
- **Minimal Broken-Image Icons**: Failed images (in grid, lightbox, and filmstrip) stop spinning immediately and render as compact inline SVG icons with tooltips and a **Retry** button.
- **Upgraded Lightbox**: Zoom (`+`/`-`/`0`/wheel/double-click), pan, keyboard navigation (`←`/`→`, `Space` slideshow, `I` info drawer, `Esc` close), rich metadata panel with stacked icon action buttons (star **Favorite**, link **Copy URL**, external-link **Open Note**, eye-off **Hide**/**Restore** — one below the other, full-width), and bottom filmstrip bar.
- **Code-Safe Markdown Scanning**: Ignores images and `# comment` headers inside fenced code blocks (```` ``` ```` / `~~~`, nested, unclosed, or `>`-quoted) and inline code spans (1–3+ backticks) while preserving Amplenote 4-space indented nested list/task images.
- **Blank Missing Captions**: Images without captions leave the caption row hidden instead of showing placeholder text.
- **Fixed Independent Scrolling**: Full-height `100vh` flex shell with independent scrollable tag tree and gallery pane (`overscroll-behavior: contain`).

## Configuration (Consolidated: 3 → 1 Setting)

Only **1** setting is required (the legacy viewer UUID and mode settings are obsolete):

| Setting Key | Purpose |
|---|---|
| `Gallery_Image_Audit_UUID [Do not Edit!]` | UUID of the `Image Gallery Audit` note under `-reports/-image-gallery` |

## Technical Details

- **Entry point**: `gallery.js` (thin plugin export wiring `appOption`, `noteOption`, `renderEmbed`, and `onEmbedCall`).
- **Modular structure (`lib/`)**:
  - `lib/constants.js` — Single setting key, cache/preference keys, 8 themes, and fresh regex factories.
  - `lib/api.js` — Exclusive `app.*` boundary, OR-union / multi-AND tag filtering, batch note scanner, and UUID-guarded audit logging.
  - `lib/htmlBuilder.js` — Zero-CDN offline HTML viewer and export engine (chunked grid, pooled cards, tag tree, lightbox, focus trapping).
  - `lib/features/` — Focused command handlers (`viewerGallery.js`, `listGallery.js`, `downloadGallery.js`, `renderGalleryEmbed.js`).
  - `lib/utils/` — Pure helpers (`cacheUtils.js`, `dataUtils.js`, `dateUtils.js`, `markdownUtils.js`).
- **Build artifact**: `build/gallery.compiled.js` (`154,348` bytes), bundled into an Amplenote-compatible IIFE expression via `node esbuild.js 08`.

## Development & Verification

```bash
# Run unit and regression tests (8 suites, 95 tests)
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
