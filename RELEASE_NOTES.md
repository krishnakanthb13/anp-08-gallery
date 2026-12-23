# Release Notes — Gallery Plugin (`anp-08-gallery`)

## v0.0.34 (2026-12-23)

- **Install (Amplenote Marketplace):** https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf
- **Video Walkthrough (YouTube):** https://youtu.be/lGPqp_AKZe4

### 🚀 New Features
- **Chunked Masonry Grid & Card Pool:** Large galleries now render 60 cards per chunk via a scroll sentinel observer and reuse pooled card DOM elements keyed uniquely per item so scrolling and filtering stay fast.
- **Persistent Display Preferences:** Sidebar state, captions visibility, lazy-loading mode, tag-combine mode (`FREE` / `OR` / `AND`), and broken-image toggle now persist in `ANP_Gallery_Prefs_v1` and survive **Clear Cache**.
- **Clear Cache Control:** Added a **Clear Cache** button backed by the new `clearCache` RPC to wipe only the stored gallery index while keeping favorites, hidden images, and display preferences intact.
- **Broken-Image Reconnect Self-Heal:** When the browser comes back online, broken cards automatically clear their error state and retry loading.
- **Enhanced Status & Error Feedback:** The load/refresh status popup now reports scoped scans, unreadable note counts (`failedCount`), quota-trimmed/degraded cache status, and scan errors (`loadMode: "error"`).

### ⚡ Improvements
- **True Tag AND/OR Filtering:** Tag filtering now normalizes array and comma-separated inputs, unions OR tags, intersects AND tags one by one, and falls back to `^vault` notes when no tags are supplied.
- **Accessibility Polish:** Added modal focus trapping (`Tab` cycling) across lightbox, help, and status modals, `aria-live="polite"` status announcements, `role="tree"` / `role="treeitem"` semantics with keyboard activation, and `--accent-soft` CSS token parity across all 8 themes.
- **Payload & Cache Hardening:** Removed redundant `href`/`tags` twin fields from scanned items and added `QuotaExceededError` retry with trimmed cache payloads (`degraded: true`).
- **Locale-Independent Timestamps & Cleaner Markdown:** Switched export/audit timestamps to zero-padded `YYYYMMDD`/`HHMMSS`, improved `cleanMarkdown()` to unwrap links and preserve punctuation, joined two-line blockquote captions, and added an inline-code fast path.
- **Slideshow & Resize Hygiene:** Automatically pauses slideshows when the tab is hidden (`visibilitychange`) and repartitions masonry columns cleanly on resize.

### 🐛 Bug Fixes
- **Safe Markdown Escaping:** Escaped link, table, and audit metacharacters in `List!`, `Download!`, and `Viewer!` outputs and slugged header anchors properly.
- **Audit Note Recovery:** Verified stored audit UUIDs with `findNoteByUuid()`, recreating only when `null` while propagating real lookup errors and guarding empty `createNote()` results.
- **Plugin Status Cleanup:** Switched status updates to `app.context.setStatus`, separated open vs. audit error handling in `viewerGallery.js`, and ensured status messages always clear in `finally`.
- **Offset-0 Header Images & Duplicate Keys:** Included images at offset `0` in `defaultHeader` and keyed `removeDuplicates()` on `noteUuid|src|caption` so deduplication is independent of property order.

### 📚 Documentation
- Updated `README.md` with full Amplenote Plugin Note installation instructions, the metadata/settings table (`Gallery_Image_Audit_UUID [Do not Edit!]`), command/RPC usage table, and technical layout.
- Added file-header documentation to `gallery.js` and JSDoc comments across `lib/features/listGallery.js` and `lib/features/viewerGallery.js`.
- Synced `CODE_DOCUMENTATION.md`, `DESIGN_PHILOSOPHY.md`, and `ds.md` with the v0.0.26–v0.0.34 changes and rebuilt bundle size (`154,348` bytes).
- Added GPL v3 `LICENSE`, `RELEASE_NOTES.md`, `SOCIAL_MEDIA.md`, and `youtube/PREP.md`.

### 🏗️ Infrastructure & Maintenance
- Rebuilt `build/gallery.compiled.js` (`154,348` bytes) with `node esbuild.js 08`.
- Expanded Jest test coverage to **8 suites / 95 passing tests**, including the new `test/runtime.test.js` jsdom runtime suite covering sentinel chunk loading, reconnect self-heal, duplicate-URL card identity, and Clear Cache preference retention.
- Verified ESLint passes on `gallery.js` and `lib/` with 0 errors and 0 warnings.
