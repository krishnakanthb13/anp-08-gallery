# Code Documentation — `anp-08-gallery`

## Architecture Overview

`anp-08-gallery` is a modular ESM Amplenote plugin featuring a thin entry point, isolated `app.*` API wrappers, pure utility modules (including browser `localStorage` caching), a zero-CDN interactive HTML viewer/export engine, and focused feature handlers. `esbuild.js` compiles everything into `build/gallery.compiled.js` (`83,404` bytes).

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
| `lib/utils/dateUtils.js` | Locale formatting and `YYMMDD`/`HHMMSS` timestamps | `formatDateTime()`, `getCurrentDateTime()` |
| `lib/utils/markdownUtils.js` | Header cleaning, image/caption extraction, duplicate-header disambiguation, link formatting | `cleanMarkdown()`, `extractImagesFromContent()`, `extractHeaderImages()`, `formatImageLinks()` |
| `lib/features/viewerGallery.js` | Opens Full Screen Viewer (all notes or single note) with audit logging | `openGalleryFullScreen()`, `openNoteGalleryFullScreen()` |
| `lib/features/renderGalleryEmbed.js` | Cache-first `renderEmbed` and `onEmbedCall` RPCs (`refresh`, `openNote`) | `renderGalleryEmbed()`, `handleEmbedCall()` |
| `lib/features/listGallery.js` | Summary-enriched `List!` Markdown generator with shared `formatSectionEntry()` and optional Full Screen open | `listGallery()` |
| `lib/features/downloadGallery.js` | Reuses `scanNotesImages()` for HTML, Markdown, JSON, and CSV-safe exports | `downloadGallery()` |

## Key Technical Decisions

- **1-Setting Consolidation**: Only `Gallery_Image_Audit_UUID [Do not Edit!]` is kept; legacy viewer UUID/mode settings were removed in favor of Full Screen embeds and `localStorage` caching.
- **Zero-CDN Performance**: Replaced UIkit CDN with pure vanilla CSS masonry (`column-width: 230px`, native aspect ratios, shimmer skeletons + `opacity` fade-in) and JS (`content-visibility: auto`, `IntersectionObserver` lazy loading, cached tag tree via `rebuildTagTreeCache()`, cooperative batch scanning every 10 notes).
- **Robust Broken-Image & Lightbox Handling**: All three `<img>` paths (grid cards, lightbox main image, filmstrip thumbnails) guard URLs with `sanitizeUrl()`, suppress raw alt-text overflow (`font-size: 0; color: transparent`), sync failures into `state.brokenUrls` (hidden by default behind `#btn-broken`), render compact inline SVG icons, and use `state.lbRenderToken` to discard stale `onload`/`onerror` callbacks. Sandbox-blocked browser fullscreen API calls were removed.
- **Safe HTML Export & Security**: Uses `document.documentElement.cloneNode(true)` + `XMLSerializer` (no `outerHTML` or `innerHTML`), escapes `<`, `>`, `&`, `\u2028`, `\u2029` in embedded JSON, restricts URLs to `http:`/`https:`, neutralizes CSV formulas (CWE-1236), and renders inline SVG source/broken icons via `document.createElementNS()`.
- **Clean UX Details**: On-demand spyglass search bar (`/` / `Ctrl+F`, double-`Esc` clear/close), built-in About & Shortcuts modal (`?` / `H`), and blank `DEFAULT_CAPTION = ""` (legacy placeholder normalized away on load).
- **Graceful Degradation**: Safe `setSetting` check when omitted by host runtime, `online`/`offline` banner with cache fallback, delayed `1500ms` blob URL revocation, and prompt-cancel guards.

## Verification

- **Tests**: 7/7 suites, 51/51 tests passing (includes inline `<script>` parse verification via `new Function()`) — see [gallery.test.md](./test/gallery.test.md).
- **Security**: 0 Critical, 0 Warnings, 10 Passed — see [SECURITY.md](./SECURITY.md).
- **Lint & Bundle**: ESLint `0` errors / `0` warnings; `node esbuild.js 08` clean.
