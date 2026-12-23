# Social Media Drafts — Gallery Plugin (`anp-08-gallery`)

## Released: Gallery v0.0.34 (2026-12-23)

### LinkedIn
(Plain text only — target ~1,500 chars)

Released: Gallery v0.0.34 for Amplenote!

If you embed images across hundreds of Amplenote notes, finding them later usually means digging through search results one note at a time. The Gallery plugin brings every image together into a fast, offline-ready visual dashboard — without duplicating your media files or relying on external CDNs.

With v0.0.34, the focus is speed, reliability, and polish for large vaults:
- Chunked masonry grid (60 cards per chunk) with pooled card reuse so big galleries stay smooth
- True tag AND/OR filtering, hierarchical collapsible tag tree, and FREE / OR / AND combine modes
- Persistent display preferences (sidebar, captions, lazy loading, tag mode, broken toggle) that survive Clear Cache
- New Clear Cache control that resets only the stored index while keeping your Favorites and Hidden lists intact
- Automatic reconnect self-heal when broken images come back online
- Better accessibility with modal focus trapping, aria-live announcements, and keyboard-navigable tag trees
- Full offline HTML export plus note-grouped Markdown, JSON, and CSV exports
- 8 light and dark themes with instant switching

Behind the scenes, the plugin is bundled into a single 154 KB file with zero external dependencies and backed by 8 Jest test suites (95 passing tests, including jsdom runtime tests).

Check out the code and documentation on GitHub:
https://github.com/krishnakanthb13/anp-08-gallery
Install from Amplenote Marketplace:
https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf
Watch the walkthrough on YouTube:
https://youtu.be/lGPqp_AKZe4

#OpenSource #Amplenote #PKM #Productivity #JavaScript #WebDev #Dev #Update

---

### Twitter / X
(Plain text only — max 280 chars)

Gallery v0.0.34 for Amplenote is out!
Chunked masonry, AND/OR tags, Clear Cache, 8 themes, offline exports.

Install: https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf
Video: https://youtu.be/lGPqp_AKZe4
Repo: https://github.com/krishnakanthb13/anp-08-gallery

---

### Bluesky
(Plain text only — max 300 chars)

Released: Gallery v0.0.34 for Amplenote!
Zero-CDN gallery: chunked masonry, AND/OR tags, Clear Cache, 8 themes, offline exports.

Install: https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf
Video: https://youtu.be/lGPqp_AKZe4
Repo: https://github.com/krishnakanthb13/anp-08-gallery #Amplenote

---

### Mastodon
(Plain text / basic Markdown — max 500 chars)

Released: Gallery v0.0.34 for Amplenote!

Zero-CDN, offline-ready image gallery plugin for your notes.

New in v0.0.34:
- Chunked masonry grid & card reuse
- AND/OR tag filters & persistent prefs
- Clear Cache (keeps Favorites & Hidden)
- Reconnect self-heal & a11y
- 95/95 passing tests

Install: https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf
Video: https://youtu.be/lGPqp_AKZe4
Repo: https://github.com/krishnakanthb13/anp-08-gallery

#Amplenote #PKM #OpenSource

---

### Reddit
- **Suggested Subreddits:** `r/Amplenote`, `r/NoteTaking`, `r/PKM`, `r/Productivity`, `r/javascript`, `r/webdev`, `r/SideProject`
- **Suggested Title:** Released Gallery v0.0.34 for Amplenote — zero-CDN masonry image gallery with chunked loading, AND/OR tag filters, and offline exports

Hey everyone! I just released **v0.0.34** of **Gallery** (`anp-08-gallery`), an open-source Amplenote plugin that collects, caches, lists, exports, and lets you interactively browse all images embedded across your notes — without duplicating image files or pulling in any external CDNs.

**What it does:**
- **Full Screen Viewer (`Viewer! (Full Screen)` & `Open Images in Gallery`):** Natural-aspect flex masonry layout with a hierarchical `/` tag tree, `FREE` / `OR` / `AND` tag modes, live spyglass search (`/` or `Ctrl+F`), 8 cycling light/dark themes (`T`), lightbox with zoom/pan/slideshow/filmstrip, and Favorites/Hidden/Broken filters.
- **List!:** Generates a summary-enriched Markdown gallery note (`AN` / `EXT` counts, unique tags, optional Table format, optional Header segregation) and can open the filtered set straight in the Full Screen Viewer.
- **Download!:** Exports standalone zero-CDN HTML (with inline SVG favicon), or note-grouped Markdown, JSON, and formula-safe CSV.

**Interesting technical updates in v0.0.34:**
- **Scaling large vaults:** Switched to chunked rendering (60 cards at a time via an `IntersectionObserver` scroll sentinel) with pooled card reuse keyed uniquely per item, so filtering and scrolling don't rebuild the entire DOM.
- **Cache resilience:** Added `QuotaExceededError` retry with trimmed payloads and a `degraded` warning flag when browser `localStorage` is tight, plus a **Clear Cache** button that clears only the stored index while preserving display prefs (`ANP_Gallery_Prefs_v1`), Favorites, and Hidden lists.
- **True AND/OR tag filtering:** Since `app.filterNotes({ tag })` handles comma-separated tags as OR, the scanner now normalizes array/string inputs, unions OR tags, and intersects AND tags one-by-one.
- **Testing:** Added a jsdom runtime test suite (`test/runtime.test.js`) that executes the generated viewer HTML to test scroll-sentinel chunking (`60 -> 120 -> 130`), reconnect self-heal in Lazy On mode, duplicate-URL card identity, and Clear Cache preference retention. All **8 suites / 95 tests** pass and ESLint is clean.

**Tech stack:** Modular vanilla ESM + `esbuild` (compiles to a single `154,348`-byte zero-dependency IIFE bundle) + Jest + jsdom.

- **Install (Amplenote Marketplace):** https://www.amplenote.com/plugins/LpRxpXKGkgqC4G1Ba4iV6nDf
- **Video walkthrough:** https://youtu.be/lGPqp_AKZe4
- **Repo & docs:** https://github.com/krishnakanthb13/anp-08-gallery
