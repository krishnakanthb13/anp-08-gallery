# Design Philosophy — `anp-08-gallery`

## Core Ideology

`anp-08-gallery` turns the images scattered across your Amplenote notes into a fast, cohesive, offline-capable gallery — **without duplicating media files, lagging on reopen, or depending on external CDNs**.

## Guiding Principles

### 1. Reference, Don't Duplicate
Images remain at their original URLs. Gallery views, Markdown lists, and exports act as lightweight indexes rather than copying assets into Amplenote storage.

### 2. Zero-Dependency Speed & Offline Resilience
- **No external CDN libraries**: Replacing UIkit with pure vanilla CSS/JS removes ~500 KB of external assets, eliminates network failure points, and enables 100% offline UI rendering.
- **Cache-first reopen (metadata only)**: Tiered in-memory + `localStorage` caching (`cacheUtils.js`) stores only image URLs and note metadata — never downloaded image binaries — so reopening and refreshing stay lightweight and fast, while browser `<img>` loading handles pixel fetches on demand.
- **Load only what you see**: `IntersectionObserver` defers off-screen image loading and lets users export only the images currently visible on screen — entirely client-side.
- **Instant interactions at scale**: Theme switches snap in a single frame without universal CSS invalidation, JS flex-column masonry delivers natural aspect ratios without column-rebalancing flicker, filtering avoids rebuilding unchanged DOM trees or strings, code-block/inline-code scanning skips non-rendered image syntax while honoring Amplenote's indented nested lists, every interactive control supports visible keyboard focus (`:focus-visible`) with consistent inline SVG icons, and lightbox info actions stack one below the other as full-width icon buttons so the panel reads as a calm, scannable action list instead of a wrapping row.

### 3. Calm, Honest Failure & Loading States
- Loading and refreshing large vaults takes time depending on system speed and note count; a dedicated status modal communicates that upfront, stays safely locked while a refresh is actively running, and unlocks immediately once finished (or failed). Standalone HTML exports skip the modal so exported files open straight into the photos.
- Broken images are hidden by default behind a `Broken (N)` toggle; when revealed, they appear as lightweight inline SVG icons across the grid, lightbox, and filmstrip with a clear reason and a **Retry** button.
- Missing captions stay blank instead of cluttering the UI with placeholder text.
- Controls that are blocked by Amplenote's iframe sandbox (like the browser Fullscreen API) are removed rather than left broken.
- Offline mode surfaces a clear non-blocking banner while keeping cached browsing usable.
- Cancelling any prompt exits silently; per-note scan errors are logged and skipped so one bad note never breaks the entire gallery.

### 4. Security by Default
- Every interpolated value is treated as untrusted: JSON script-breakout escaping, zero `innerHTML`/`outerHTML`, strict `https:` (plus `data:image/`) URL validation, CWE-1236 CSV formula neutralization, and `rel="noopener noreferrer"` on outbound links.

### 5. Minimal Configuration & Clean Boundaries
- Consolidated from 3 settings down to **1** (`Gallery_Image_Audit_UUID [Do not Edit!]`).
- All `app.*` interactions live behind `lib/api.js`, pure logic lives in `lib/utils/`, and shared rendering lives once in `lib/htmlBuilder.js`.

### 6. Verified Before Shipped
Every feature, refactor, and hardening pass is verified by ESLint (`0` errors on plugin source), inline `<script>` parse checks, jsdom runtime checks for chunked sentinel scrolling/reconnect healing/card identity, a clean `esbuild` bundle, a security sweep (`0` findings), and Jest regression coverage (`95/95` passing in this plugin; `3,494/3,494` repo-wide).
