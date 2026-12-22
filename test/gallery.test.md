# Test Report — gallery (`anp-08-gallery`)

**Date**: 2026-12-22
**Runner**: Jest 29.7.0 (`--experimental-vm-modules`, `--testEnvironment=jsdom`)
**Execution Time**: 9.328 s

## Summary

| Metric | Result |
|:---|:---|
| Total test suites | 7 ✅ |
| Total tests | 41 |
| Passed | 41 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 9/10 |
| Regression Coverage | Yes |

## Test Suite Breakdown

| Suite | Tests | Status | Focus |
|:---|:---:|:---:|:---|
| `test/constants.test.js` | 5 | ✅ Pass | Setting keys, metadata, `IMAGE_ID_REGEX`, fresh regex factories |
| `test/dateUtils.test.js` | 4 | ✅ Pass | `formatDateTime()` & `getCurrentDateTime()` happy path + invalid date |
| `test/dataUtils.test.js` | 4 | ✅ Pass | `removeDuplicates()`, `downloadTextFile()` + blob URL revoke cleanup |
| `test/markdownUtils.test.js` | 10 | ✅ Pass | `cleanMarkdown()`, image/caption extraction, duplicate header disambiguation, table/doc formatting |
| `test/htmlBuilder.test.js` | 4 | ✅ Pass | HTML output + XSS/SRI/`rel=noopener noreferrer`/inline SVG regressions |
| `test/api.test.js` | 8 | ✅ Pass | Tag filtering/dedup, get/create note settings, audit logging, UUID & nullish guards |
| `test/gallery.test.js` | 6 | ✅ Pass | Entry exports, prompt-cancel guards, `Viewer!` validation fix, unset `renderEmbed` setting |

## Regression Verification Notes
- **`Viewer!` validation fix**: Verified `Viewer!` alerts when `noteOrAll` is missing (previously bypassed by `!noteOrAll === 1`).
- **Prompt cancel safety**: Verified `List!`, `Download!`, and `Viewer!` exit cleanly when `app.prompt()` returns `null`.
- **`renderEmbed` unset setting**: Verified unset `Gallery_Image_Viewer_AllImgs [Do not Edit!]` falls back to vault notes without throwing.
- **Security regressions**: Verified `buildGalleryHtml()` escapes `</script>`/`<`/`>`/`&`, avoids `innerHTML` and inline `onerror=`, pins UIkit 3.21.9 assets with SHA-384 SRI hashes, uses `rel="noopener noreferrer"`, and uses an inline SVG fallback.
- **Resource cleanup**: Verified `downloadTextFile()` revokes object URLs via `URL.revokeObjectURL()`.

## Artifacts
- Raw log: [gallery.test.log](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.log)
- Plaintext summary: [gallery.test.txt](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.txt)
- Markdown report: [gallery.test.md](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.md)
