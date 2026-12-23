# Code Documentation — `anp-08-gallery`

## Architecture Overview

`anp-08-gallery` is a modular ESM Amplenote plugin featuring a thin entry point, isolated `app.*` API wrappers, pure utility modules (including browser `localStorage` caching), a zero-CDN interactive HTML viewer/export engine, and focused feature handlers. `esbuild.js` compiles everything into `build/gallery.compiled.js` (`136,897` bytes).

```mermaid
flowchart TD
    Entry["gallery.js (plugin entry)"] --> Features["lib/features/"]
    Features --> PeekFS["viewerGallery.js (Full Screen)"]
    Features --> List["listGallery.js"]
    Features --> Download["downloadGallery.js"]
    Features --> Embed["renderGalleryEmbed.js (renderEmbed + onEmbedCall)"]
    PeekFS --> Api["lib/api.js (app.* boundary)"]
    List --> Api
    Download --> Api
    Embed --> Api
    Api --> Utils["lib/utils/ (pure helpers + cacheUtils)"]
    List --> Utils
    Download --> Utils
    Embed --> Utils
    Download --> Html["lib/htmlBuilder.js (zero-CDN UI & lightbox)"]
    Embed --> Html
    Api --> Constants["lib/constants.js"]
    Utils --> Constants
    Html --> Constants
```

## Module Map

| File | Responsibility | Key Exports |
|---|---|---|
| `gallery.js` | Thin plugin entry (21 lines) | `default` (`appOption`, `noteOption`, `renderEmbed`, `onEmbedCall`) |
| `lib/constants.js` | Single setting key, metadata, embed/cache config, 8 themes, fresh regex factories | `SETTINGS_KEYS`, `EMBED_CONFIG`, `CACHE_KEYS`, `THEMES`, `SCAN_BATCH_SIZE`, `DOWNLOAD_REVOKE_DELAY_MS`, `getHeaderPattern()`, `getImagePattern()` |
| `lib/api.js` | Exclusive `app.*` boundary, Full Screen opener, cooperative batch scanner, audit logging | `openFullScreenViewer`, `scanNotesImages`, `filterNotesByTags`, `appendAuditReport`, `setSetting`, `setPluginStatus`, UUID-guarded note helpers |
| `lib/htmlBuilder.js` | Zero-CDN, offline-ready HTML viewer & export engine (tag tree, 8 themes, lazy observer, lightbox) | `buildGalleryHtml(jsonOrItems, options)` |
| `lib/utils/cacheUtils.js` | Tiered in-memory + `globalThis.localStorage` cache with timestamp | `loadGalleryCache()`, `saveGalleryCache()`, `clearGalleryCache()` |
| `lib/utils/dataUtils.js` | Deduplication, CWE-1236 CSV sanitization, source detection, delayed-revoke download | `removeDuplicates()`, `sanitizeCSVCell()`, `isAmplenoteImage()`, `downloadTextFile()` |
| `lib/utils/dateUtils.js` | `DD MMM YYYY - HH:MM:SS AM/PM` formatting and `YYMMDD`/`HHMMSS` timestamps | `formatDateTime()`, `getCurrentDateTime()` |
| `lib/utils/markdownUtils.js` | Code-safe stripping, header cleaning, image/caption extraction, duplicate-header disambiguation, link formatting | `cleanMarkdown()`, `stripCodeContent()`, `extractImagesFromContent()`, `extractHeaderImages()`, `formatImageLinks()` |
| `lib/features/viewerGallery.js` | Opens Full Screen Viewer (all notes or single note) with audit logging | `openGalleryFullScreen()`, `openNoteGalleryFullScreen()` |
| `lib/features/renderGalleryEmbed.js` | Cache-first `renderEmbed` and `onEmbedCall` RPCs (`refresh`, `openNote`) | `renderGalleryEmbed()`, `handleEmbedCall()` |
| `lib/features/listGallery.js` | Summary-enriched `List!` Markdown generator with shared `formatSectionEntry()` and optional Full Screen open | `listGallery()` |
| `lib/features/downloadGallery.js` | Reuses `scanNotesImages()` (all notes when tags omitted) for note-grouped HTML/Markdown/JSON/CSV-safe exports | `downloadGallery()` |

## Key Technical Decisions

- **1-Setting Consolidation**: Only `Gallery_Image_Audit_UUID [Do not Edit!]` is kept; legacy viewer UUID/mode settings were removed in favor of Full Screen embeds and `localStorage` caching.
- **Browser `localStorage` Keys (Cache vs Preferences)**: `CACHE_KEYS` separates volatile metadata cache from user preferences so **Refresh** never wipes user curation: `ANP_Gallery_Cache_v1` (links + metadata index, overwritten on Refresh), `ANP_Gallery_Hidden_v1` (JSON array of hidden image URLs), `ANP_Gallery_Favorites_v1` (JSON array of favorited image URLs), and `ANP_Gallery_Theme_v1`. All four are local to the browser/device — only `Gallery_Image_Audit_UUID [Do not Edit!]` is stored in Amplenote plugin settings.
- **Metadata-Only Refresh & Cache Contract**: `onEmbedCall("refresh")` calls `scanNotesImages(app, { allImages: true })` and persists **only image URLs and metadata** (`noteName`, `noteUuid`, `noteUrl`, `tags`, `created`, `updated`, `caption`, `imageName`, `src`, `isAmplenote`) plus `refreshedAt` via `saveGalleryCache()`, returning `{ items, refreshedAt, noteCount }`. No image binaries are downloaded, base64-encoded, or stored by the plugin. Image pixels are fetched solely by browser `<img>` elements at render time (`Lazy On` via `IntersectionObserver` with `rootMargin: "120px"`, or `Load All`), so offline image rendering depends on the browser's own HTTP cache while the metadata index remains immediately available.
- **Load & Refresh Status Modal (`#status-modal`)**: `buildGalleryHtml()` accepts `loadMode` (`""` | `"cache"` | `"scan"`) and `noteCount`, passed by `renderGalleryEmbed()` (`""` for standalone `Download!` exports). `showStatusModal()` uses DOM helpers (`replaceChildren` + `document.createElementNS` icons, no `innerHTML`) and enforces `statusModalBusy`: during **Refresh**, `#btn-status-close`, `#btn-status-x`, backdrop click, `Esc`, and `#btn-refresh` are locked until completion or error, then unlocked and focused. On initial `"scan"` or `"cache"` opens, the modal appears in completed state with image/note counts, last-refreshed time, and the system-speed/note-count notice, ready to dismiss. `viewerGallery.js` and `renderGalleryEmbed.js` also surface the same message via `setPluginStatus()`.
- **Clean Dashboard Layout, Tag Modes & Export Scope**: `.media-wrap img` uses `max-width: 100%; width: auto; height: auto; object-fit: contain;` so images smaller than the column render at native `1:1` resolution without upscaling. Source badges live inside `.card-meta-row` on the bottom-right beside `.card-title` instead of floating over the image corner, keeping images unobstructed and hiding cleanly with **Captions**. The Tag Tree defaults to `FREE` (single-select, replacing previous selection and trimming multi-selection on switch) alongside `OR` and `AND` via `setTagMode()`. The **Export** dropdown uses an `Export Scope` toggle (`All Filtered (N)` default | `In View (M)`) with live counts refreshed on open across HTML, JSON, CSV, and Markdown. Status counters (`#count-pill`, `#refresh-pill`) live in an organized two-group footer (`.footer-group`).
- **Favorites & Hidden Curation**: `toggleFavoriteImage()` persists starred URLs to `ANP_Gallery_Favorites_v1`, updates `#btn-favorites`, the card star button (`buildFavoriteIcon`), and `#lb-fav-btn` (via `setLbButtonLabel()` so the star icon survives the Favorite/Favorited label flip) in place without re-rendering the grid unless `showFavoritesOnly` is active. Favorited cards keep their amber star visible (`.card.is-favorite .card-actions { opacity: 1; }`).
- **Full Screen Embed Navigation**: `openFullScreenViewer()` calls `app.openEmbed({ view: "fullscreen", ...initialArgs })` and navigates to `https://www.amplenote.com/notes/plugins/${pluginUUID}` per Amplenote's `app.openEmbed` specification.
- **UI/UX, Icons & Accessibility Polish**: Consistent Lucide-style `currentColor` inline SVGs across toolbar/modal/card actions and lightbox info-panel buttons (created via `document.createElementNS` for dynamic icons), toolbar `.toolbar-sep` grouping, 2-line clamped captions, floating Scroll-to-Top button (`#btn-scroll-top`), visible `:focus-visible` outlines, `:focus-within` card action reveal, `tabular-nums` counters, font smoothing, dropdown `slideDown` animation, dashed `.empty-state` card, and padded `.feature-list` items in the synced Guide & Shortcuts modal (`?` or `h`).
- **Zero-Jump Flex Masonry & Performance**: Replaced CSS multi-column (`column-width`) and `content-visibility: auto` with **JS flex-column masonry** (`.gallery-grid` flex row + `.masonry-col` stacks via `layoutMasonryColumns()`). Cards stay permanently assigned to their column so loading images never rebalance or jump across columns; `ResizeObserver` re-buckets existing DOM nodes only when the column count changes. `loadCardImage()` uses a `settled` guard, skips the shimmer class on cached images, and sets `img.loading = "eager"` after `IntersectionObserver` triggers. Theme switching scopes custom scrollbars to scrollable containers (never `*`), omits redundant `backdrop-filter: blur(4px)` on opaque badges, and temporarily sets `html.theme-switching` to suppress color transitions for a single-frame snap. Search uses a precomputed non-enumerable `_hay` string, `applyFilters(rebuildTree)` avoids unnecessary tag-tree DOM rebuilds, and `markLoaded()`/`img.onload` only update `#btn-broken` when a broken URL is actually cleared.
- **Lightbox Zoom Fix**: `@keyframes imgFadeIn` animates `opacity` only (no `transform` or `both` fill-mode lock), allowing inline `style="transform: translate(...) scale(...)"` from `+`, `-`, `0`, wheel, double-click, and drag pan to work without conflict.
- **Stacked Lightbox Info Actions**: The info-panel actions (`#lb-fav-btn`, `#lb-copy-url`, `#lb-open-note`, `#lb-hide-btn`) stack vertically in `.lb-actions` (flex column, full-width buttons, icon + label left-aligned, one below the other) instead of wrapping in a row. Each carries a Lucide-style inline SVG: star (`buildFavoriteIcon`), link and external-link (`buildLbIcon("link"|"external")`), and eye-off/eye for Hide/Restore (`buildLbIcon("eye-off"|"eye")`). Labels are rebuilt with icon + `<span>` via `setLbButtonLabel()` on open/favorite-toggle so icons survive Favorite⇄Favorited and Hide⇄Restore flips; `.btn svg` sizes them at 13px.
- **`List!` Hardening**: `listGallery.js` uses `headerImages[header.text] || []` (prevents `defaultHeader` bleed), `formatTagsList()` for readable comma-space tags (or `—`), and `escapeTableText()` to escape `|` in Markdown table cells.
- **Code-Safe Markdown Scanning**: `stripCodeContent()` strips fenced code blocks (```` ``` ```` and `~~~`, nested, unclosed, and `>`-quoted) and inline backtick code spans (preserving line breaks for captions and header positions) before `extractImagesFromContent()` and `extractHeaderImages()`. It intentionally leaves 4-space indented lines intact because Amplenote uses indentation for nested lists and tasks.
- **Robust Broken-Image & Lightbox Handling**: All three `<img>` paths (grid cards, lightbox main image, filmstrip thumbnails) guard URLs with `sanitizeUrl()`, suppress raw alt-text overflow (`font-size: 0; color: transparent`), sync failures into `state.brokenUrls` (hidden by default behind `#btn-broken`), render compact inline SVG icons, and use `state.lbRenderToken` to discard stale `onload`/`onerror` callbacks. Sandbox-blocked browser fullscreen API calls were removed.
- **Safe HTML Export & Security**: Uses `document.documentElement.cloneNode(true)` + `XMLSerializer` (no `outerHTML` or `innerHTML`), escapes `<`, `>`, `&`, `\u2028`, `\u2029` in embedded JSON, restricts URLs to `http:`/`https:`, neutralizes CSV formulas (CWE-1236), and renders inline SVG source/broken icons via `document.createElementNS()`.
- **Note-Grouped Exports & Inline SVG Favicon**: `buildGalleryHtml()` embeds a zero-CDN inline SVG `<link rel="icon" type="image/svg+xml">` preserved by both `Download!` and client-side `Export → HTML` (`XMLSerializer`). Both `downloadGallery.js` and `htmlBuilder.js` use `groupItemsByNote()` to emit structured outputs: Markdown (`## [Note Name](url)`, `> **Tags:** ... | **Images:** N`, images + optional captions), JSON (note objects with `images[]`), and CSV (`noteName,noteTags,imageIndex,source,noteLink,noteUrl,noteUuid,created,updated,imageUrl,imageName,caption`, CWE-1236 sanitized). `Download!` notes in the prompt that leaving both Tag fields empty includes all `^vault` notes.
- **Deterministic Timestamps**: Both `formatDateTime()` (`lib/utils/dateUtils.js`) and `formatRefreshLabel()` (`lib/htmlBuilder.js`) output `DD MMM YYYY - HH:MM:SS AM/PM` across footer pills, status popups, and note metadata.
- **Clean UX Details**: On-demand spyglass search bar (`/` / `Ctrl+F`, double-`Esc` clear/close), built-in About & Shortcuts modal (`?` / `H`), and blank `DEFAULT_CAPTION = ""` (legacy placeholder normalized away on load).
- **Graceful Degradation**: Safe `setSetting` check when omitted by host runtime, `online`/`offline` banner with cache fallback, delayed `1500ms` blob URL revocation, and prompt-cancel guards.

## Verification

- **Tests**: 7/7 suites, 61/61 tests passing (includes inline `<script>` parse verification via `new Function()`, inline SVG favicon, note-grouped md/json/csv export checks, optional-tags `Download!`, closable status modal / `loadMode`, `DD MMM YYYY - HH:MM:SS AM/PM` formatting, jsdom-scoped tests, and code-block/inline-code scan exclusions) — see [gallery.test.md](./test/gallery.test.md).
- **Security**: 0 Critical, 0 Warnings, 10 Passed — see [SECURITY.md](./SECURITY.md).
- **Lint & Bundle**: ESLint `0` errors / `0` warnings; `node esbuild.js 08` clean.
