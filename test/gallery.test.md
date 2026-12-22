# Test Report — gallery (`anp-08-gallery`)

**Date**: 2026-12-22
**Runner**: Jest 29.7.0 (`--experimental-vm-modules`, `--testEnvironment=jsdom`)
**Execution Time**: 5.087 s

## Summary

| Metric | Result |
|:---|:---|
| Total test suites | 7 ✅ |
| Total tests | 57 |
| Passed | 57 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 10/10 |
| Regression Coverage | Yes |

## Test Suite Breakdown

| Suite | Tests | Status | Focus |
|:---|:---:|:---:|:---|
| `test/constants.test.js` | 5 | ✅ Pass | Single-setting consolidation, 8 themes, embed/cache keys, regex factories |
| `test/dateUtils.test.js` | 4 | ✅ Pass | `formatDateTime()` & `getCurrentDateTime()` happy path + invalid date |
| `test/dataUtils.test.js` | 7 | ✅ Pass | `removeDuplicates()`, `sanitizeCSVCell()` (CWE-1236), `isAmplenoteImage()`, delayed `downloadTextFile()`, `cacheUtils` |
| `test/markdownUtils.test.js` | 16 | ✅ Pass | `cleanMarkdown()`, `stripCodeContent()` (fenced/tilde/nested/unclosed/quoted blocks & inline spans, indented list preservation), image/caption extraction, duplicate header disambiguation, table/doc formatting |
| `test/htmlBuilder.test.js` | 8 | ✅ Pass | Zero-CDN engine, 8 themes, tag tree cache, `XMLSerializer` export (no `outerHTML`), dynamic default theme, XSS regressions, inline `<script>` syntax check |
| `test/api.test.js` | 9 | ✅ Pass | Tag filtering/dedup, Full Screen viewer API, safe `setSetting`, UUID guards |
| `test/gallery.test.js` | 8 | ✅ Pass | Entry exports, prompt-cancel guards, caching, `refresh`/`openNote` RPCs, `List!` summary stats + open-in-Full-Screen |

## Artifacts
- Raw log: [gallery.test.log](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.log)
- Plaintext summary: [gallery.test.txt](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.txt)
- Markdown report: [gallery.test.md](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-08-gallery/test/gallery.test.md)
