# Security Audit — `anp-08-gallery`
**Date**: 2026-12-22 (Post-Makeover Follow-up: All Findings Cleared)
**Auditor**: Agent

## Summary
| Severity | Count |
|---|---|
| 🔴 Critical | 0 |
| 🟡 Warning | 0 |
| 🟢 Passed | 10 |

## Findings

### 🔴 Critical
- None.

### 🟡 Warning / Informational
- None. The prior informational `document.documentElement.outerHTML` note in `lib/htmlBuilder.js` has been resolved:
  - Replaced `outerHTML` read with `document.documentElement.cloneNode(true)` + `new XMLSerializer().serializeToString(clonedRoot)`, stripping transient `.open` / `.show` classes before export.
  - Security re-scan now returns **0 hits** across all source files.

### 🟢 Passed
- **0 hits** across dangerous-pattern scan (`eval(`, `document.write`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `new Function`, secrets, `javascript:`, `onerror=`).
- Zero external CDN dependencies (UIkit CDN removed completely; 100% offline-ready).
- No hardcoded secrets, API keys, passwords, tokens, or 20+ character alphanumeric credential literals found.
- Embedded JSON escapes `<`, `>`, `&`, `\u2028`, and `\u2029` (both initial render and client-side HTML export).
- All outbound `target="_blank"` links include `rel="noopener noreferrer"`.
- `sanitizeUrl()` restricts rendered image/link URLs strictly to `http:` / `https:`.
- CSV / RAW exports neutralize formula injection via `sanitizeCSVCell()` (CWE-1236 / RFC 4180).
- Broken-image fallback uses an inline SVG created with `document.createElementNS()` (zero external requests).
- `npm audit --omit=dev` reported **0 vulnerabilities**.
- ESLint passed with **0 errors, 0 warnings**; `node esbuild.js 08` compiled cleanly.

---

## Previous Audit — 2026-12-22 (Post-Makeover Sweep — Zero-CDN Viewer & Refactor)
**Auditor**: Agent

### Summary
| Severity | Count |
|---|---|
| 🔴 Critical | 0 |
| 🟡 Warning | 0 (1 informational note) |
| 🟢 Passed | 9 |

### Findings

### 🔴 Critical
- None.

### 🟡 Warning / Informational
- **Informational — `document.documentElement.outerHTML` read in export** (`lib/htmlBuilder.js`, L987): Used read-only to serialize the self-contained HTML export with only the visible/filtered subset. Embedded JSON escapes `<`, `>`, `&`, `\u2028`, and `\u2029`, and no value is written back to `outerHTML`/`innerHTML`.

### 🟢 Passed
- Zero external CDN dependencies (UIkit CDN removed completely; 100% offline-ready).
- No hardcoded secrets, API keys, passwords, tokens, or 20+ character alphanumeric credential literals found.
- No `eval()`, `document.write()`, `innerHTML`, `insertAdjacentHTML`, `new Function()`, or inline `onerror=` usage in executable code.
- Embedded JSON escapes `<`, `>`, `&`, `\u2028`, and `\u2029` (both initial render and client-side HTML export).
- All outbound `target="_blank"` links include `rel="noopener noreferrer"`.
- `sanitizeUrl()` restricts rendered image/link URLs strictly to `http:` / `https:`.
- CSV / RAW exports neutralize formula injection via `sanitizeCSVCell()` (CWE-1236 / RFC 4180).
- Broken-image fallback uses an inline SVG created with `document.createElementNS()` (zero external requests).
- `npm audit --omit=dev` reported **0 vulnerabilities**; ESLint passed with **0 errors, 0 warnings**.

---

## Previous Audit — 2026-12-22 (Follow-up: Warnings Resolved)
**Auditor**: Agent

### Summary
| Severity | Count |
|---|---|
| 🔴 Critical | 0 remaining (3 fixed & verified) |
| 🟡 Warning | 0 remaining (3 fixed & verified) |
| 🟢 Passed | 8 |

### Findings

### 🔴 Critical
- None remaining.

### 🟡 Warning
- None remaining. All 3 prior warnings resolved:
  1. **SRI added to UIkit 3.21.9 CDN assets** (`lib/htmlBuilder.js`): Added verified SHA-384 `integrity` hashes (computed from raw bytes via `System.Net.WebClient` + SHA-384) and `crossorigin="anonymous"` to `uikit.min.css`, `uikit.min.js`, and `uikit-icons.min.js`.
  2. **Reverse-tabnabbing mitigation** (`lib/htmlBuilder.js`): Added `rel="noopener noreferrer"` to the footer `target="_blank"` link.
  3. **Removed external fallback image dependency** (`lib/htmlBuilder.js`): Replaced `https://img.icons8.com/dusk/64/no-image.png` with a self-contained inline SVG `data:image/svg+xml` URI.

### 🟢 Passed
- No hardcoded secrets, API keys, passwords, tokens, or 20+ character alphanumeric credential literals found in plugin source.
- No `eval()`, `document.write()`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `new Function()`, or inline `onerror=` usage in executable code.
- JSON embedded in `<script>` escapes `<`, `>`, `&`, `\u2028`, and `\u2029`.
- UIkit CDN CSS/JS include verified SHA-384 SRI hashes and `crossorigin="anonymous"`.
- External footer link uses `rel="noopener noreferrer"`.
- Broken-image fallback uses an inline SVG data URI with no external network request.
- `npm audit --omit=dev` reported **0 vulnerabilities**.
- ESLint passed with **0 errors, 0 warnings** and bundle compiled cleanly (`node esbuild.js 08`).

---

## Previous Audit — 2026-12-22 (Initial Sweep)
**Auditor**: Agent

### Summary
| Severity | Count |
|---|---|
| 🔴 Critical | 0 remaining (3 fixed & verified) |
| 🟡 Warning | 3 |
| 🟢 Passed | 5 |

### Findings

### 🔴 Critical (Fixed & Verified)
1. **DOM XSS via `div.innerHTML` and inline `onerror` handler** — `lib/htmlBuilder.js` (formerly lines 146–151)
   - **Risk**: User-controlled note data (`item.href`, `item.src`, `item.caption`, `item.alt`) was interpolated directly into `innerHTML` with no escaping or URL scheme validation (allowing HTML injection or `javascript:` URLs).
   - **Fix**: Replaced with `document.createElement()`, `replaceChildren()`, `setAttribute('data-caption', ...)`, `img.addEventListener('error', ...)`, and a `sanitizeUrl()` helper restricting links/images to `http:` / `https:`.
   - **Verification**: Re-scan confirms zero `innerHTML` or `onerror=` usages remain in executable code.
2. **DOM XSS via `button.innerHTML`** — `lib/htmlBuilder.js` (formerly lines 183–186)
   - **Risk**: User-controlled tag names (`${tag}`) were interpolated directly into `button.innerHTML`.
   - **Fix**: Built the icon `<span>` via `document.createElement('span')` and inserted tag text via `document.createTextNode(tag)`.
   - **Verification**: Re-scan confirms zero `innerHTML` assignments remain.
3. **Script-tag breakout via raw JSON interpolation** — `lib/htmlBuilder.js` (formerly line 136)
   - **Risk**: Embedding unescaped `${jsonTemplate}` inside `<script>const jsonData = ...;</script>` allowed a note title, tag, caption, or URL containing `</script>` to break out of the script element.
   - **Fix**: Escaped `<`, `>`, `&`, `\u2028`, and `\u2029` as Unicode escape sequences before embedding inside `<script>`.
   - **Verification**: Re-bundled with `node esbuild.js 08` (Pass) and passed ESLint (`0` errors).

### 🟡 Warning (Requires User Review)
1. **External CDN assets without Subresource Integrity (SRI)** — `lib/htmlBuilder.js`
   - UIkit CSS/JS are loaded from `https://cdn.jsdelivr.net/npm/uikit@3.21.9/...` without `integrity` and `crossorigin` attributes.
2. **External link missing `rel="noopener noreferrer"`** — `lib/htmlBuilder.js`
   - The footer link `<a href="https://public.amplenote.com/LpRxpX/gallery" target="_blank">` does not include `rel="noopener noreferrer"`.
3. **External fallback image dependency** — `lib/htmlBuilder.js`
   - Failed image loads fall back to `https://img.icons8.com/dusk/64/no-image.png`, which triggers an external request when an image errors.

### 🟢 Passed
- No hardcoded secrets, API keys, passwords, tokens, or 20+ character alphanumeric credential literals found in plugin source.
- No `eval()`, `document.write()`, `outerHTML`, `insertAdjacentHTML`, or `new Function()` usage found.
- `npm audit --omit=dev` reported **0 vulnerabilities**.
- ESLint passed with **0 errors, 0 warnings** after fixes.
- Bundle compiled cleanly (`node esbuild.js 08` → `anp-08-gallery/build/gallery.compiled.js`).
