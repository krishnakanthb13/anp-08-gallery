import { describe, it, expect } from "@jest/globals";
import {
    SETTINGS_KEYS,
    REPORT_TAG,
    AUDIT_NOTE_NAME,
    VIEWER_NOTE_NAME,
    ALL_NOTES_PLACEHOLDER_UUID,
    IMAGE_RESOLUTION,
    DEFAULT_CAPTION,
    IMAGE_ID_REGEX,
    getHeaderPattern,
    getImagePattern,
    HORIZONTAL_LINE,
    GALLERY_INTRO,
    TABLE_HEADER,
} from "../lib/constants.js";

describe("constants — Happy Path", () => {
    it("exports expected setting keys and metadata constants", () => {
        expect(SETTINGS_KEYS.AUDIT_UUID).toBe("Gallery_Image_Audit_UUID [Do not Edit!]");
        expect(SETTINGS_KEYS.VIEWER_UUID).toBe("Gallery_Image_Viewer_UUID [Do not Edit!]");
        expect(SETTINGS_KEYS.VIEWER_ALL_IMGS).toBe("Gallery_Image_Viewer_AllImgs [Do not Edit!]");
        expect(REPORT_TAG).toEqual(["-reports/-image-gallery"]);
        expect(AUDIT_NOTE_NAME).toBe("Image Gallery Audit");
        expect(VIEWER_NOTE_NAME).toBe("Gallery: Image Viewer");
        expect(ALL_NOTES_PLACEHOLDER_UUID).toBe("00000000-0000-0000-0000-000000000000");
        expect(IMAGE_RESOLUTION).toBe("300");
        expect(DEFAULT_CAPTION).toBeTruthy();
        expect(HORIZONTAL_LINE).toContain("---");
        expect(GALLERY_INTRO).toContain("Welcome to your Gallery!");
        expect(TABLE_HEADER).toContain("| Note | Tags | Created | Updated | Images |");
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

    it("matches Amplenote-only images when allImages is false", () => {
        const pattern = getImagePattern(false);
        const content = [
            "![a](https://images.amplenote.com/id-1.png)",
            "![b](https://example.com/other.png)",
        ].join("\n");
        const matches = [...content.matchAll(pattern)].map((m) => m[1]);
        expect(matches).toEqual(["https://images.amplenote.com/id-1.png"]);
    });

    it("matches all images when allImages is true", () => {
        const pattern = getImagePattern(true);
        const content = [
            "![a](https://images.amplenote.com/id-1.png)",
            "![b](https://example.com/other.png)",
        ].join("\n");
        const matches = [...content.matchAll(pattern)].map((m) => m[1]);
        expect(matches).toEqual([
            "https://images.amplenote.com/id-1.png",
            "https://example.com/other.png",
        ]);
    });
});
