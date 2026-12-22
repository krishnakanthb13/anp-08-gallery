# Code Documentation — `anp-08-gallery`

## Architecture Overview

`anp-08-gallery` is organized as a modular ESM plugin with a thin entry point, isolated Amplenote API wrappers, pure utility modules, a shared HTML gallery builder, and focused feature handlers. `esbuild.js` bundles everything into `build/gallery.compiled.js`.

```mermaid
flowchart TD
    Entry["gallery.js (plugin entry)"] --> Features["lib/features/"]
    Features --> List["listGallery.js"]
    Features --> Download["downloadGallery.js"]
    Features --> Viewer["viewerGallery.js"]
    Features --> Embed["renderGalleryEmbed.js"]
    List --> Api["lib/api.js (app.* boundary)"]
    Download --> Api
    Viewer --> Api
    Embed --> Api
    List --> Utils["lib/utils/ (pure helpers)"]
    Download --> Utils
    Embed --> Utils
    Download --> Html["lib/htmlBuilder.js"]
    Embed --> Html
    Api --> Constants["lib/constants.js"]
    Utils --> Constants
```

## Module Map

| File | Responsibility | Key Exports |
|---|---|---|
| `gallery.js` | Thin Amplenote plugin definition (14 lines) | `default` (`appOption["List!"]`, `"Download!"`, `"Viewer!"`, `renderEmbed`) |
| `lib/constants.js` | Setting keys, note/tag names, defaults, markdown blocks, fresh regex factories | `SETTINGS_KEYS`, `REPORT_TAG`, `AUDIT_NOTE_NAME`, `VIEWER_NOTE_NAME`, `IMAGE_ID_REGEX`, `getHeaderPattern()`, `getImagePattern()` |
| `lib/api.js` | Exclusive boundary for all `app.*` calls, UUID validation, and contextual error logging | `promptUser`, `showAlert`, `getNoteContent`, `createNote`, `replaceNoteContent`, `insertNoteContent`, `findNoteByUuid`, `filterVaultNotes`, `getSetting`, `setSetting`, `navigateToNote`, `getPluginUuid`, `filterNotesByTags`, `getOrCreateNoteBySetting`, `appendAuditReport` |
| `lib/htmlBuilder.js` | Standalone UIkit 3.21.9 HTML gallery builder shared by `Download!` and `renderEmbed` | `buildGalleryHtml(jsonTemplate)` |
| `lib/utils/dateUtils.js` | Locale date formatting and `YYMMDD`/`HHMMSS` timestamp generation | `formatDateTime()`, `getCurrentDateTime()` |
| `lib/utils/dataUtils.js` | Deduplication and browser download trigger with blob URL cleanup | `removeDuplicates()`, `downloadTextFile()` |
| `lib/utils/markdownUtils.js` | Markdown header cleaning, image/caption extraction, header-to-image grouping, and link formatting | `cleanMarkdown()`, `extractImagesFromContent()`, `extractHeaderImages()`, `formatImageLinks()` |
| `lib/utils/index.js` | Barrel re-export for `lib/utils/` | All utility functions |
| `lib/features/listGallery.js` | Implements `List!` (document/table output, optional H1–H3 header segregation, audit log) | `listGallery(app)` |
| `lib/features/downloadGallery.js` | Implements `Download!` (`html`, `markdown`, `json`, `raw` exports, audit log) | `downloadGallery(app)` |
| `lib/features/viewerGallery.js` | Implements `Viewer!` (persists view mode + UUID, embeds `<object data="plugin://...">`, audit log) | `viewerGallery(app)` |
| `lib/features/renderGalleryEmbed.js` | Implements `renderEmbed` (reads persisted mode/UUID with unset-setting fallback, renders HTML gallery) | `renderGalleryEmbed(app, ...args)` |
| `lib/features/index.js` | Barrel re-export for `lib/features/` | All 4 feature handlers |

## Key Technical Decisions

- **Regex Factories**: `getHeaderPattern()` and `getImagePattern(allImages)` return fresh `RegExp` instances so global `/g` flag `lastIndex` state never leaks across calls.
- **No Unnecessary Re-computation**: Note-level fields (`formatDateTime`, `note.tags.join(',')`, `noteUrl`, `noteLink`) are hoisted outside inner loops; `IMAGE_ID_REGEX` matches are cached per image; bulk outputs use array `.push()` + `.join("")`.
- **Safe HTML Generation**: `buildGalleryHtml()` escapes `<`, `>`, `&`, `\u2028`, and `\u2029` inside embedded JSON, constructs DOM nodes via `document.createElement()` / `replaceChildren()` (no `innerHTML` or inline `onerror`), validates URL schemes via `sanitizeUrl()` (`http:` / `https:` only), pins UIkit CDN assets with SHA-384 SRI hashes, sets `rel="noopener noreferrer"` on external links, and embeds an inline SVG fallback image.
- **Error Handling & Guards**: All feature handlers guard against `app.prompt()` returning `null`; `Viewer!` enforces `!noteOrAll || (noteOrAll === 2 && !noteDetails)`; `renderGalleryEmbed` handles an unset `VIEWER_ALL_IMGS` setting by falling back to `^vault` notes; `api.js` validates UUIDs and logs contextual errors.

## Testing

Unit and regression tests live in `anp-08-gallery/test/` (7 suites, 41 tests passing). See [gallery.test.md](./test/gallery.test.md) for full details.
