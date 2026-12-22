import { describe, it, expect } from "@jest/globals";
import {
    SETTINGS_KEYS,
    REPORT_TAG,
    AUDIT_NOTE_NAME,
    IMAGE_RESOLUTION,
    DEFAULT_CAPTION,
    IMAGE_ID_REGEX,
    EMBED_CONFIG,
    CACHE_KEYS,
    THEMES,
    getHeaderPattern,
    getImagePattern,
    HORIZONTAL_LINE,
    GALLERY_INTRO,
    TABLE_HEADER,
} from "../lib/constants.js";

describe("constants — Happy Path", () => {
    it("consolidates settings down to a single AUDIT_UUID key", () => {
        expect(Object.keys(SETTINGS_KEYS)).toEqual(["AUDIT_UUID"]);
        expect(SETTINGS_KEYS.AUDIT_UUID).toBe("Gallery_Image_Audit_UUID [Do not Edit!]");
    });

    it("exports metadata, embed, cache, and 8-theme cycling definitions", () => {
        expect(REPORT_TAG).toEqual(["-reports/-image-gallery"]);
        expect(AUDIT_NOTE_NAME).toBe("Image Gallery Audit");
        expect(EMBED_CONFIG.aspectRatio).toBeGreaterThan(0);
        expect(CACHE_KEYS.GALLERY_DATA).toBeTruthy();
        expect(CACHE_KEYS.THEME).toBeTruthy();
        expect(CACHE_KEYS.HIDDEN_IMAGES).toBeTruthy();
        expect(THEMES).toHaveLength(8);
        expect(THEMES.filter((t) => t.type === "light")).toHaveLength(4);
        expect(THEMES.filter((t) => t.type === "dark")).toHaveLength(4);
        expect(IMAGE_RESOLUTION).toBe("300");
        expect(DEFAULT_CAPTION).toBe("");
        expect(HORIZONTAL_LINE).toContain("---");
        expect(GALLERY_INTRO).toContain("Welcome to your Gallery!");
        expect(TABLE_HEADER).toContain("| Note | Source | Tags |");
    });

    it("extracts image identifier using IMAGE_ID_REGEX", () => {
        const match = "https://images.amplenote.com/abc123/photo.png".match(IMAGE_ID_REGEX);
        expect(match?.[1]).toBe("photo.png");
    });

    it("returns a fresh RegExp from getHeaderPattern on every call", () => {
        const first = getHeaderPattern();
        const second = getHeaderPattern();
        expect(first).not.toBe(second);
        expect(first.global).toBe(true);
        expect(first.multiline).toBe(true);
    });

    it("matches Amplenote-only images when allImages is false and all images when true", () => {
        const content = [
            "![a](https://images.amplenote.com/id-1.png)",
            "![b](https://example.com/other.png)",
        ].join("\n");
        expect([...content.matchAll(getImagePattern(false))].map((m) => m[1])).toEqual([
            "https://images.amplenote.com/id-1.png",
        ]);
        expect([...content.matchAll(getImagePattern(true))].map((m) => m[1])).toEqual([
            "https://images.amplenote.com/id-1.png",
            "https://example.com/other.png",
        ]);
    });
});
