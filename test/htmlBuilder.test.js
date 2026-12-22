import { describe, it, expect } from "@jest/globals";
import { buildGalleryHtml } from "../lib/htmlBuilder.js";

describe("buildGalleryHtml — Happy Path", () => {
    it("returns a complete HTML document containing serialized image data", () => {
        const data = JSON.stringify([
            {
                href: "https://images.amplenote.com/a.png",
                src: "https://images.amplenote.com/a.png",
                caption: "Sample",
                alt: "Note A",
                tags: "photos",
            },
        ]);
        const html = buildGalleryHtml(data);
        expect(html).toContain("<!DOCTYPE html>");
        expect(html).toContain("https://images.amplenote.com/a.png");
        expect(html).toContain("populateGallery(jsonData)");
        expect(html).toContain("updateTagButtons(jsonData)");
    });
});

describe("buildGalleryHtml — Security Regression", () => {
    it("escapes </script> and HTML meta-characters inside embedded JSON", () => {
        const payload = JSON.stringify([
            { href: "https://example.com/x.png", src: "https://example.com/x.png", caption: "</script><script>alert(1)</script>", alt: "a&b", tags: "t" },
        ]);
        const html = buildGalleryHtml(payload);
        expect(html).not.toContain("</script><script>alert(1)</script>");
        expect(html).toContain("\\u003c/script\\u003e");
        expect(html).toContain("a\\u0026b");
    });

    it("does not contain innerHTML assignments or inline onerror handlers", () => {
        const html = buildGalleryHtml("[]");
        const scriptSection = html.split("<script>")[1] || "";
        expect(scriptSection).not.toMatch(/\.innerHTML\s*=/);
        expect(html).not.toMatch(/\bonerror=/i);
    });

    it("includes SRI integrity hashes, crossorigin, rel=noopener noreferrer, and inline SVG fallback", () => {
        const html = buildGalleryHtml("[]");
        expect(html).toContain('integrity="sha384-DoOyh/xGd0lpfrJhveU/Vr66r0D4OTk0Cr3yLunwlt0IuMBUIZp1d2kiuRJw9Tg8"');
        expect(html).toContain('integrity="sha384-tkWMqWQ0YMPWAdBUCaWGtenWX1h2aYpliVVVEA28X6VUcBx8ADYmmkmPur5MWA8k"');
        expect(html).toContain('integrity="sha384-m7ADpdVgk+bd9ETlkfrdV3dhmSLQnCpFAWKdENV9H7UcfbcWh+gci+V5z57yA39W"');
        expect(html).toContain('crossorigin="anonymous"');
        expect(html).toContain('rel="noopener noreferrer"');
        expect(html).toContain("data:image/svg+xml");
        expect(html).not.toContain("img.icons8.com");
    });
});
