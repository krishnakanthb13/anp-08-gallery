# Design Philosophy — `anp-08-gallery`

## Core Ideology

`anp-08-gallery` exists to give Amplenote users a single, fast way to browse, catalog, and export images already living across their notes — **without copying assets, bloating storage, or breaking links**.

## Guiding Principles

### 1. Reference, Don't Duplicate
Images are referenced by their original URLs rather than re-uploaded or cloned inside Amplenote. Generated gallery notes, exports, and embedded views act as lightweight indexes over your existing knowledge base.

### 2. Clear Boundaries (Modular Isolation)
The plugin evolved from a single 1,347-line file into small, single-responsibility modules:
- **Pure logic stays pure** (`lib/utils/`): parsing, formatting, and deduplication have zero dependency on `app.*` so they are trivial to reason about and test.
- **Side effects live at one boundary** (`lib/api.js`): UUID checks, settings access, and error logging happen in one place.
- **Shared presentation lives once** (`lib/htmlBuilder.js`): both `Download!` (HTML export) and `renderEmbed` (in-note viewer) render from the exact same gallery template so fixes and visual upgrades benefit both automatically.

### 3. Security by Default
Because gallery HTML renders untrusted user content (note names, captions, tags, and external image URLs), safety cannot be an afterthought:
- Treat every interpolated value as potentially hostile (`</script>` breakout escaping, no `innerHTML`, no inline event handlers, strict `http:`/`https:` URL validation).
- Minimize external attack surface (SHA-384 SRI on UIkit CDN assets, `rel="noopener noreferrer"` on outbound links, self-contained inline SVG fallback).

### 4. Graceful Degradation Over Silent Failures
- Cancelling any prompt exits quietly instead of throwing.
- Unset viewer settings fall back to browsing the vault instead of crashing.
- Per-note processing errors are logged and skipped so one bad note never blocks the rest of a gallery.

### 5. Verified Before Shipped
Every refactor, styling update, and security fix is backed by ESLint (`0` errors), a clean `esbuild` bundle check, and a fast Jest regression suite locked to the plugin's real edge cases.
