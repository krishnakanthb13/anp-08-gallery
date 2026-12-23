import { describe, it, expect } from "@jest/globals";
import {
    cleanMarkdown,
    stripCodeContent,
    extractImagesFromContent,
    extractHeaderImages,
    formatImageLinks,
} from "../lib/utils/markdownUtils.js";

describe("cleanMarkdown — Happy Path", () => {
    it("strips markdown formatting symbols and trims whitespace", () => {
        expect(cleanMarkdown("  **My _Header_!** #1  ")).toBe("My Header! #1");
    });

    it("preserves punctuation that is valid in header names and anchors", () => {
        expect(cleanMarkdown("C++ & .NET (2026)")).toBe("C++ & .NET (2026)");
    });

    it("unwraps markdown links/images to their text", () => {
        expect(cleanMarkdown("See [the docs](https://example.com) ![pic](https://x/y.png)")).toBe("See the docs pic");
    });

    it("returns empty string for formatting-only input", () => {
        expect(cleanMarkdown("***___")).toBe("");
    });
});

describe("extractImagesFromContent — Happy Path & Edge Cases", () => {
    const sample = [
        "![one](https://images.amplenote.com/img1.png)",
        "> First caption",
        "![two](https://example.com/ext.jpg)",
        "> External caption",
    ].join("\n");

    it("extracts only Amplenote images and their captions when allImages is false", () => {
        const images = extractImagesFromContent(sample, false, "fallback");
        expect(images).toEqual([
            { url: "https://images.amplenote.com/img1.png", caption: "First caption" },
        ]);
    });

    it("extracts all images when allImages is true", () => {
        const images = extractImagesFromContent(sample, true, "fallback");
        expect(images).toEqual([
            { url: "https://images.amplenote.com/img1.png", caption: "First caption" },
            { url: "https://example.com/ext.jpg", caption: "External caption" },
        ]);
    });

    it("joins two consecutive blockquote caption lines", () => {
        const content = "![x](https://images.amplenote.com/a.png)\n> Line one\n> Line two";
        expect(extractImagesFromContent(content, false)).toEqual([
            { url: "https://images.amplenote.com/a.png", caption: "Line one Line two" },
        ]);
    });

    it("uses defaultCaption when no caption line follows the image", () => {
        const images = extractImagesFromContent("![x](https://images.amplenote.com/a.png)", false, "No caption");
        expect(images).toEqual([{ url: "https://images.amplenote.com/a.png", caption: "No caption" }]);
    });

    it("returns an empty array when note has no images", () => {
        expect(extractImagesFromContent("Just plain text", true)).toEqual([]);
    });

    it("ignores images inside fenced backtick and tilde code blocks", () => {
        const content = [
            "![real-before](https://images.amplenote.com/before.png)",
            "```markdown",
            "![inside-backtick](https://images.amplenote.com/skip1.png)",
            "```",
            "~~~md",
            "![inside-tilde](https://example.com/skip2.png)",
            "~~~",
            "````markdown",
            "```",
            "![inside-nested](https://images.amplenote.com/skip3.png)",
            "```",
            "````",
            "![real-after](https://example.com/after.png)",
        ].join("\n");

        expect(extractImagesFromContent(content, true)).toEqual([
            { url: "https://images.amplenote.com/before.png", caption: "" },
            { url: "https://example.com/after.png", caption: "" },
        ]);
    });

    it("ignores images inside unclosed fenced code blocks to end of document", () => {
        const content = [
            "![real](https://images.amplenote.com/real.png)",
            "```js",
            "const md = '![skip](https://images.amplenote.com/skip.png)';",
        ].join("\n");

        expect(extractImagesFromContent(content, true)).toEqual([
            { url: "https://images.amplenote.com/real.png", caption: "" },
        ]);
    });

    it("ignores images inside single, double, and triple-backtick inline code spans", () => {
        const content = [
            "Use `![inline1](https://images.amplenote.com/skip1.png)` to embed.",
            "Or ``![inline2](https://example.com/skip2.png)`` here.",
            "Or ```![inline3](https://example.com/skip3.png)``` on one line.",
            "Real: ![keep](https://images.amplenote.com/keep.png)",
        ].join("\n");

        expect(extractImagesFromContent(content, true)).toEqual([
            { url: "https://images.amplenote.com/keep.png", caption: "" },
        ]);
    });

    it("still extracts images inside 4-space indented lists/tasks (Amplenote nesting)", () => {
        const content = [
            "- Parent task",
            "    - ![nested](https://images.amplenote.com/nested.png)",
        ].join("\n");

        expect(extractImagesFromContent(content, true)).toEqual([
            { url: "https://images.amplenote.com/nested.png", caption: "" },
        ]);
    });

    it("ignores images inside fenced code blocks quoted with >", () => {
        const content = [
            "> ```md",
            "> ![quoted-code](https://images.amplenote.com/skip.png)",
            "> ```",
            "![keep](https://images.amplenote.com/keep.png)",
        ].join("\n");

        expect(extractImagesFromContent(content, true)).toEqual([
            { url: "https://images.amplenote.com/keep.png", caption: "" },
        ]);
    });
});

describe("extractHeaderImages — Happy Path & Edge Cases", () => {
    it("associates images with their nearest preceding header", () => {
        const content = [
            "# Section A",
            "![a](https://images.amplenote.com/a.png)",
            "> Cap A",
            "## Section B",
            "![b](https://images.amplenote.com/b.png)",
        ].join("\n");

        const { headers, headerImages } = extractHeaderImages(content, false);
        expect(headers.map((h) => h.text)).toEqual(["defaultHeader", "Section A", "Section B"]);
        expect(headerImages["Section A"]).toEqual([
            { url: "https://images.amplenote.com/a.png", caption: "Cap A" },
        ]);
        expect(headerImages["Section B"]).toEqual([
            { url: "https://images.amplenote.com/b.png", caption: "" },
        ]);
    });

    it("disambiguates duplicate header names with numeric suffixes", () => {
        const content = [
            "## Photos",
            "![1](https://images.amplenote.com/1.png)",
            "## Photos",
            "![2](https://images.amplenote.com/2.png)",
        ].join("\n");

        const { headerImages } = extractHeaderImages(content, false);
        expect(headerImages["Photos"]).toHaveLength(1);
        expect(headerImages["Photos_2"]).toHaveLength(1);
    });

    it("keeps an image at offset 0 in the defaultHeader bucket", () => {
        const content = "![lead](https://images.amplenote.com/lead.png)\n# Section\n![b](https://images.amplenote.com/b.png)";
        const { headerImages } = extractHeaderImages(content, false);
        expect(headerImages["defaultHeader"]).toEqual([
            { url: "https://images.amplenote.com/lead.png", caption: "" },
        ]);
        expect(headerImages["Section"]).toHaveLength(1);
    });

    it("ignores code-block headers (# comments) and code-block images", () => {
        const content = [
            "# Real Section",
            "```python",
            "# Not a header",
            "![skip](https://images.amplenote.com/skip.png)",
            "```",
            "![real](https://images.amplenote.com/real.png)",
        ].join("\n");

        const { headers, headerImages } = extractHeaderImages(content, true);
        expect(headers.map((h) => h.text)).toEqual(["defaultHeader", "Real Section"]);
        expect(headerImages["Real Section"]).toEqual([
            { url: "https://images.amplenote.com/real.png", caption: "" },
        ]);
    });
});

describe("formatImageLinks — Happy Path", () => {
    const images = [
        { url: "https://images.amplenote.com/id1.png", caption: "Caption 1" },
        { url: "https://images.amplenote.com/id2.png", caption: "" },
    ];

    it("formats links for table mode with <br> separators", () => {
        const output = formatImageLinks(images, true);
        expect(output).toContain("![id1.png\\|300](https://images.amplenote.com/id1.png)<br>> Caption 1");
        expect(output).toContain("<br>![id2.png\\|300](https://images.amplenote.com/id2.png)");
    });

    it("formats links for document mode with blockquote captions", () => {
        const output = formatImageLinks(images, false);
        expect(output).toContain("![id1.png\\|300](https://images.amplenote.com/id1.png)\n> Caption 1");
        expect(output).toContain("![id2.png\\|300](https://images.amplenote.com/id2.png)");
    });
});
