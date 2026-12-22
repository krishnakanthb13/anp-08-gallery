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
});
