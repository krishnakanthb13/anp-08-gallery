import { describe, it, expect } from "@jest/globals";
import {
    cleanMarkdown,
    extractImagesFromContent,
    extractHeaderImages,
    formatImageLinks,
} from "../lib/utils/markdownUtils.js";

describe("cleanMarkdown — Happy Path", () => {
    it("strips markdown formatting symbols and trims whitespace", () => {
        expect(cleanMarkdown("  **My _Header_!** #1  ")).toBe("My Header 1");
    });

    it("returns empty string for symbol-only input", () => {
        expect(cleanMarkdown("***###___")).toBe("");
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

    it("uses defaultCaption when no caption line follows the image", () => {
        const images = extractImagesFromContent("![x](https://images.amplenote.com/a.png)", false, "No caption");
        expect(images).toEqual([{ url: "https://images.amplenote.com/a.png", caption: "No caption" }]);
    });

    it("returns an empty array when note has no images", () => {
        expect(extractImagesFromContent("Just plain text", true)).toEqual([]);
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
