# Test Report — gallery (`anp-08-gallery`)

**Date**: 2026-12-23
**Runner**: Jest 29.7.0 (`--experimental-vm-modules`, `--testEnvironment=jsdom`)
**Execution Time**: ~15.4 s (gallery-scoped run)

## Summary

| Metric | Result |
|:---|:---|
| Total test suites | 8 ✅ |
| Total tests | 95 |
| Passed | 95 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 10/10 |
| Regression Coverage | Yes |

Plugin-scoped verification: **8 suites / 95 tests passed**; ESLint on plugin source (`gallery.js` + `lib/`) clean; bundle rebuilt at 154,348 bytes. The full repo suite (`305 suites / 3,494 tests` passed) was verified in the preceding audit pass and not re-run for this plugin-scoped follow-up.

## Test Suite Breakdown

| Suite | Tests | Status | Focus |
|:---|:---:|:---:|:---|
| `test/constants.test.js` | 5 | ✅ Pass | Single-setting consolidation, cache/prefs keys, 8 themes, regex factories |
| `test/dateUtils.test.js` | 5 | ✅ Pass | `formatDateTime()` (`DD MMM YYYY - HH:MM:SS AM/PM`) & `getCurrentDateTime()` `YYYYMMDD`/`HHMMSS` incl. midnight zero-padding |
| `test/dataUtils.test.js` | 9 | ✅ Pass | `removeDuplicates()` (noteUuid\|src\|caption keys), `sanitizeCSVCell()` (CWE-1236), `isAmplenoteImage()`, delayed `downloadTextFile()`, cache quota-retry/degraded |
| `test/markdownUtils.test.js` | 20 | ✅ Pass | `cleanMarkdown()` (formatting-only strip, punctuation/link handling), `stripCodeContent()`, image/caption extraction incl. multi-line captions, header images incl. offset-0 default bucket, duplicate-header disambiguation |
| `test/htmlBuilder.test.js` | 19 | ✅ Pass | Zero-CDN engine, theme/CSS parity (`--accent-soft`), chunked grid + card pool + sentinel observer lifetime, prefs persistence, clear-cache RPC + prefs retention, honest viewport counts, focus trap/aria-live/treeitem, https-only URLs, `failedCount`/`error`/`scoped`/`cacheDegraded` threading, resize/reconnect assertions, inline `<script>` syntax check |
| `test/api.test.js` | 17 | ✅ Pass | OR-union + multi-AND tag intersection, array tag-value normalization, vault fallback, dead-audit-UUID recovery, `findNote` error propagation, `createNote` empty guard, `context.setStatus`, Full Screen viewer API, UUID guards |
| `test/gallery.test.js` | 16 | ✅ Pass | Entry exports, prompt-cancel guards, optional-tags `Download!`, note-grouped exports, caching (`scan`/`cache` + `noteCount`), `failedCount`/`error` loadMode, degraded-cache flag, scoped array tag args, `refresh`/`clearCache`/`openNote` RPCs, `List!` summary stats + table link escaping, failed-open status clear |
| `test/runtime.test.js` | 4 | ✅ Pass | jsdom execution of generated viewer: sentinel chunk loading (60 → 120 → 130), Lazy On broken-card reconnect self-heal, duplicate-URL/different-caption card identity, Clear Cache preserves prefs |

## Artifacts
- Raw log: [gallery.test.log](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.log)
- Plaintext summary: [gallery.test.txt](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.txt)
- Markdown report: [gallery.test.md](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.md)

Note: `gallery.test.log` / `gallery.test.txt` remain committed alongside this report (regenerated each verification run).
