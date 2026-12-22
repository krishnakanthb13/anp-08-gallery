anp-08-gallery
- The viewer should be changed to peek viewer in sidebar and full screenviewer, from existing view as embed in a note
- See how list can be updated or changed or modified to a newer way of viewing or listing
- How can we improve the download option - The downloaded html should be efficient, even the html viewer should be efficient
- As efficient it should be, non of the features should be taken away, it should be and functional as it is currently or even better good
- Add in Themes - with a cycling themes
- Add View and Hide button - It should work accordingly
- Also Add an option, to download and load only the images viewed on the screen, nothing in the backend
- Fix the scrolling issue,
- Improve the tag selection on the header, if possible add it as a tree on the left sidebar or something
= Total makeover, it should be the best photo gallery viewer out there
- Also the photo full screen viewer, with whatever necessary info displayed needs a upgrade
= Also make use of the all the common-issues-and-fixes suggestions which can be used in this plugin and improved in anyway
- See if you can keep a cache in the browser or something, so with a refresh button, with info when it was refreshed, should load from cache, and this way when opening or reopening it is way faster, and does not lag everytime - this was implemented in anp-18 - refer to it if needed
- Also should handle errors of if no internet is avaliable, properly and gracefully - or in case of any other errors, should handle it
- Also should have a small icon or something - it is is a amplenote image, or non-amplenote image etc
- Also currently there are 3 settings, which are necesary based on above decisions and which are not, which ever is necessary keep as single setting if possible
- failed images keep spinning - see if you can give it an static image to make the user understand its broken for a reason.


---

## Implementation Summary (2026-12-22)

All 17 requirements above have been implemented and verified (`ESLint`: 0 errors, `Jest`: 7/7 suites & 48/48 tests passed, `esbuild`: clean build at `build/gallery.compiled.js`).

| # | Requirement | Status | Where Implemented |
|---|---|---|---|
| 1 | Peek Viewer (sidebar) & Full Screen Viewer (replacing note embed) | ✅ Done | `lib/api.js`, `lib/features/viewerGallery.js`, `gallery.js` (`appOption` + `noteOption`) |
| 2 | Modernized `List!` view/listing | ✅ Done | `lib/features/listGallery.js` (summary stats, `AN`/`EXT` source column, optional open-in-Full-Screen checkbox) |
| 3 | Efficient HTML export & viewer | ✅ Done | `lib/htmlBuilder.js` (zero-CDN vanilla CSS Grid + JS, lazy loading, `content-visibility: auto`) |
| 4 | All existing features retained or improved | ✅ Done | `List!`, `Download!` (HTML/MD/JSON/CSV-RAW), OR/AND tags, AN/all toggle, header seg, audit log |
| 5 | Cycling themes | ✅ Done | 8 themes (4 light + 4 dark), `T` shortcut, `localStorage` persistence, theme-aware scrollbars |
| 6 | View & Hide controls | ✅ Done | Toggle Tag Tree sidebar, card captions, and individual hide/restore images (`Hidden (N)`) |
| 7 | Load & export only visible on-screen images (zero backend) | ✅ Done | `IntersectionObserver` viewport tracking, `Lazy On / Load All`, client-side Visible HTML/JSON/CSV/MD exports |
| 8 | Fixed scrolling issue | ✅ Done | Full-height `100vh` flex shell with independent scrollable sidebar and gallery pane (`overscroll-behavior: contain`) |
| 9 | Left sidebar Tag Tree | ✅ Done | Collapsible hierarchical `/` nested tag tree with counts, All Images, Untagged, search, OR/AND toggle |
| 10 | Total gallery makeover | ✅ Done | `lib/htmlBuilder.js` complete redesign |
| 11 | Upgraded Full Screen Lightbox | ✅ Done | Zoom/pan, wheel, double-click, slideshow (`Space`), metadata drawer (`I`), fullscreen (`F`), stacked icon actions (star Favorite, link Copy URL, external-link Open Note, eye-off Hide/Restore — one below the other), filmstrip |
| 12 | `common-issues-and-fixes` applied | ✅ Done | `persistent-offline-caching.md`, `cycling-themes.md`, `download-options.md` (1500ms revoke + CWE-1236 CSV), `spa-iframe-sandbox-conflicts.md` |
| 13 | Browser cache + Refresh button + timestamp (`anp-18` pattern) | ✅ Done | `lib/utils/cacheUtils.js`, `lib/features/renderGalleryEmbed.js`, `Refreshed:` pill & `↻ Refresh` RPC |
| 14 | Graceful offline & error handling | ✅ Done | `navigator.onLine` / `online` / `offline` banner, cache fallback on scan errors, toast/status errors |
| 15 | Amplenote vs Non-Amplenote indicator | ✅ Done | `AN` / `EXT` badges on cards & lightbox + `All` / `AN` / `EXT` filter pills |
| 16 | Settings consolidated (3 → 1) | ✅ Done | `lib/constants.js` keeps only `Gallery_Image_Audit_UUID [Do not Edit!]` |
| 17 | Static broken-image placeholder (stop spinning) | ✅ Done | Inline SVG broken-image card with reason (`Offline`, `Failed to load`, `Invalid URL`) + **Retry** button |

### Verification
- **Tests**: `7/7` suites, `48/48` tests passed (`test/gallery.test.md`)
- **Lint**: `npx eslint "anp-08-gallery/gallery.js" "anp-08-gallery/lib"` → `0` errors, `0` warnings
- **Bundle**: `node esbuild.js 08` → `build/gallery.compiled.js` (`85,733` bytes)
