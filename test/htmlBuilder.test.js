import { describe, it, expect } from "@jest/globals";
import { buildGalleryHtml } from "../lib/htmlBuilder.js";

describe("buildGalleryHtml — Zero-CDN Gallery Engine", () => {
    it("renders a self-contained HTML document with no external CDN scripts or CSS", () => {
        const html = buildGalleryHtml(
            [{ src: "https://images.amplenote.com/a.png", noteName: "Note A", tagsList: ["work/2026"], isAmplenote: true }],
            { view: "fullscreen", refreshedAt: "2026-12-22T12:00:00Z", isEmbed: true }
        );
        expect(html).toContain("<!DOCTYPE html>");
        expect(html).not.toContain("cdn.jsdelivr.net");
        expect(html).not.toContain("uikit");
        expect(html).toContain("https://images.amplenote.com/a.png");
    });

    it("includes 8 cycling themes, tag tree sidebar, offline banner, lazy visible loading, and static broken-image SVG", () => {
        const html = buildGalleryHtml([], { view: "peek", isEmbed: true });
        expect(html).toContain('[data-theme="midnight"]');
        expect(html).toContain('[data-theme="light"]');
        expect(html).toContain('[data-theme="sepia"]');
        expect(html).toContain('[data-theme="matcha"]');
        expect(html).toContain('[data-theme="nord-light"]');
        expect(html).toContain('[data-theme="nord"]');
        expect(html).toContain('[data-theme="dracula"]');
        expect(html).toContain('[data-theme="emerald"]');
        expect(html).toContain("tag-tree");
        expect(html).toContain("offline-banner");
        expect(html).toContain("IntersectionObserver");
        expect(html).toContain("buildBrokenNode");
        expect(html).toContain("btn-refresh");
        expect(html).toContain("btn-captions");
        expect(html).toContain("btn-hidden");
        expect(html).toContain("lb-filmstrip");
    });
});

describe("buildGalleryHtml — Security Regression", () => {
    it("escapes </script> and HTML meta-characters inside embedded JSON", () => {
        const payload = JSON.stringify([
            {
                src: "https://example.com/x.png",
                caption: "</script><script>alert(1)</script>",
                noteName: "a&b",
                tagsList: ["t"],
            },
        ]);
        const html = buildGalleryHtml(payload);
        expect(html).not.toContain("</script><script>alert(1)</script>");
        expect(html).toContain("\\u003c/script\\u003e");
        expect(html).toContain("a\\u0026b");
    });

    it("does not use innerHTML or inline onerror handlers", () => {
        const html = buildGalleryHtml([]);
        const scriptSection = html.split("<script>")[1] || "";
        expect(scriptSection).not.toMatch(/\.innerHTML\s*=/);
        expect(html).not.toMatch(/\bonerror=/i);
    });

    it("uses rel=noopener noreferrer on external links", () => {
        const html = buildGalleryHtml([]);
        expect(html).toContain('rel="noopener noreferrer"');
    });

    it("uses XMLSerializer instead of outerHTML for client-side HTML export", () => {
        const html = buildGalleryHtml([]);
        expect(html).not.toContain("outerHTML");
        expect(html).toContain("XMLSerializer");
        expect(html).toContain("rebuildTagTreeCache");
        expect(html).not.toContain("lb-fs-btn");
        expect(html).not.toContain("requestFullscreen");
    });

    it("resolves default theme dynamically instead of using a magic themeIdx number", () => {
        const html = buildGalleryHtml([]);
        expect(html).not.toContain("themeIdx: 4");
        expect(html).toContain('THEMES.findIndex(t => t.id === "midnight")');
    });

    it("emits syntactically valid inline JavaScript (catches unescaped regex/template escapes)", () => {
        const html = buildGalleryHtml([
            { src: "https://images.amplenote.com/a.png", noteName: "Note A", tagsList: ["t1"] },
        ]);
        const scriptBody = html.split("<script>")[1].split("</script>")[0];
        expect(() => new Function(scriptBody)).not.toThrow();
    });

    it("includes closable status modal for refresh, initial scan, and cache load notices", () => {
        const html = buildGalleryHtml([], {
            view: "fullscreen",
            isEmbed: true,
            loadMode: "cache",
            noteCount: 12,
        });
        expect(html).toContain('id="status-modal"');
        expect(html).toContain('id="btn-status-close"');
        expect(html).toContain('id="btn-status-x"');
        expect(html).toContain("showStatusModal");
        expect(html).toContain("closeStatusModal");
        expect(html).toContain('"loadMode":"cache"');
        expect(html).toContain('"noteCount":12');
        expect(html).toContain("system speed");
        expect(html).toContain("number of notes");
        expect(html).toContain('"Refreshed: " + dd + " " + mmm + " " + yyyy + " - " + hh + ":" + mm + ":" + ss + " " + ampm');
        expect(html).not.toContain("toLocaleTimeString()");
    });

    it("includes inline SVG favicon and note-grouped export helpers for md/json/csv", () => {
        const html = buildGalleryHtml([], { view: "standalone" });
        expect(html).toContain('<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,');
        expect(html).toContain("function groupItemsByNote(items)");
        expect(html).toContain("noteName,noteTags,imageIndex,source,noteLink,noteUrl,noteUuid,created,updated,imageUrl,imageName,caption");
        expect(html).toContain("> **Tags:** ");
    });

    it("defines --accent-soft and a CSS block for every theme id (parity)", () => {
        const html = buildGalleryHtml([]);
        expect(html).toContain("--accent-soft");
        for (const id of ["light", "sepia", "matcha", "nord-light", "midnight", "nord", "dracula", "emerald"]) {
            expect(html).toContain(`[data-theme="${id}"]`);
        }
        const usedVars = [...new Set([...html.matchAll(/var\(\s*(--[a-z-]+)\s*\)/g)].map((m) => m[1]))];
        for (const v of usedVars) {
            expect(html).toContain(v + ":");
        }
    });

    it("ships chunked grid rendering, card reuse, prefs persistence, and clear-cache RPC", () => {
        const html = buildGalleryHtml([]);
        expect(html).toContain("GRID_CHUNK_SIZE");
        expect(html).toContain("renderNextChunk");
        expect(html).toContain("cardPool");
        expect(html).toContain("grid-sentinel");
        expect(html).toContain("function savePrefs");
        expect(html).toContain("prefsKey");
        expect(html).toContain("btn-clear-cache");
        expect(html).toContain("clearCache");
    });

    it("attaches the chunk sentinel observer after the sentinel exists and pools cards by unique uid", () => {
        const html = buildGalleryHtml([]);
        expect(html).toContain("function observeSentinel");
        expect(html).toContain("sentinelIo");
        expect(html).toContain("observeSentinel();");
        expect(html).not.toContain('rootMargin: "600px" }).observe(sentinel);');
        expect(html).toContain("cardPool.get(item._uid)");
        expect(html).toContain("_uid");
        expect(html).toContain("migrateLegacyKeys");
        expect(html).toContain('wrap.querySelector("img[src]")');
    });

    it("heals broken cards in lazy mode on reconnect and repartitions on resize without re-rendering", () => {
        const html = buildGalleryHtml([]);
        expect(html).toContain('card.dataset.loaded === "broken" || card.classList.contains("is-broken")');
        expect(html).toContain("layoutMasonryColumns(false)");
        expect(html).not.toContain("renderGrid(true)");
        expect(html).not.toContain('state.cardPool.forEach((card) => { delete card.dataset.loaded; });');
        expect(html).toContain('card.classList.toggle("is-broken-hidden", !state.showBroken)');
    });

    it("Clear Cache preserves preferences and refresh surfaces degraded cache info", () => {
        const html = buildGalleryHtml([]);
        expect(html).not.toContain("removeItem(CONFIG.prefsKey)");
        expect(html).toContain("Your display preferences were kept");
        expect(html).toContain("cache trimmed to fit browser storage");
    });

    it("honest viewport counts: no empty-visibleSet fallback to all-filtered", () => {
        const html = buildGalleryHtml([]);
        expect(html).not.toContain("state.visibleSet.size || state.filtered.length");
        expect(html).toContain("const visCount = state.visibleSet.size;");
        expect(html).toContain("No images in view");
    });

    it("includes focus trap, aria-live regions, treeitem semantics, and fetchpriority hints", () => {
        const html = buildGalleryHtml([]);
        expect(html).toContain("function trapFocus");
        expect(html).toContain('aria-live="polite"');
        expect(html).toContain('role="tree"');
        expect(html).toContain("treeitem");
        expect(html).toContain("fetchPriority");
    });

    it("restricts image URLs to https/data-image with honest reject reasons", () => {
        const html = buildGalleryHtml([]);
        expect(html).toContain('parsed.protocol === "https:"');
        expect(html).toContain("Insecure URL (http)");
        expect(html).not.toContain('"http:" ||');
    });

    it("threads failedCount/scanError/scoped/cacheDegraded into CONFIG and error modal", () => {
        const html = buildGalleryHtml([], {
            view: "fullscreen",
            isEmbed: true,
            loadMode: "error",
            failedCount: 3,
            scanError: "boom",
            scoped: true,
        });
        expect(html).toContain('"failedCount":3');
        expect(html).toContain('"loadMode":"error"');
        expect(html).toContain('"scoped":true');
        expect(html).toContain("Gallery Scan Failed");
        expect(html).toContain("could not be read");
    });
});
