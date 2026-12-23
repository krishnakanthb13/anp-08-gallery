/**
 * @jest-environment jsdom
 */
import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import {
    removeDuplicates,
    sanitizeCSVCell,
    isAmplenoteImage,
    downloadTextFile,
} from "../lib/utils/dataUtils.js";
import {
    loadGalleryCache,
    saveGalleryCache,
    clearGalleryCache,
} from "../lib/utils/cacheUtils.js";

describe("removeDuplicates — Happy Path & Edge Cases", () => {
    it("removes duplicate objects while preserving order", () => {
        expect(removeDuplicates([{ id: 1 }, { id: 2 }, { id: 1 }])).toEqual([{ id: 1 }, { id: 2 }]);
    });

    it("returns empty array for empty input", () => {
        expect(removeDuplicates([])).toEqual([]);
    });
});

describe("sanitizeCSVCell — Security Regression (CWE-1236)", () => {
    it("prefixes formula trigger characters with a single quote", () => {
        expect(sanitizeCSVCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
        expect(sanitizeCSVCell("+cmd|'/C calc'!A0")).toBe("'+cmd|'/C calc'!A0");
        expect(sanitizeCSVCell("-1+2")).toBe("'-1+2");
        expect(sanitizeCSVCell("@alert")).toBe("'@alert");
    });

    it("escapes internal double quotes and handles nullish input", () => {
        expect(sanitizeCSVCell('a "b" c')).toBe('a ""b"" c');
        expect(sanitizeCSVCell(null)).toBe("");
        expect(sanitizeCSVCell(undefined)).toBe("");
    });
});

describe("isAmplenoteImage — Happy Path", () => {
    it("identifies Amplenote vs external image URLs", () => {
        expect(isAmplenoteImage("https://images.amplenote.com/abc.png")).toBe(true);
        expect(isAmplenoteImage("https://example.com/photo.jpg")).toBe(false);
        expect(isAmplenoteImage("not-a-url")).toBe(false);
    });
});

describe("downloadTextFile — Delayed Revocation Regression", () => {
    let originalCreateObjectURL;
    let originalRevokeObjectURL;

    beforeEach(() => {
        jest.useFakeTimers();
        originalCreateObjectURL = global.URL.createObjectURL;
        originalRevokeObjectURL = global.URL.revokeObjectURL;
        global.URL.createObjectURL = jest.fn(() => "blob:mock-url");
        global.URL.revokeObjectURL = jest.fn();
    });

    afterEach(() => {
        jest.useRealTimers();
        global.URL.createObjectURL = originalCreateObjectURL;
        global.URL.revokeObjectURL = originalRevokeObjectURL;
    });

    it("schedules delayed cleanup and revocation (1500ms) for Safari/Firefox compatibility", () => {
        const clickSpy = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
        downloadTextFile("hello", "Gallery_JSON.json", { YYYYMMDD: "20261222", HHMMSS: "190000" });

        expect(global.URL.createObjectURL).toHaveBeenCalledTimes(1);
        expect(clickSpy).toHaveBeenCalledTimes(1);
        expect(global.URL.revokeObjectURL).not.toHaveBeenCalled();

        jest.advanceTimersByTime(1500);
        expect(global.URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
        expect(document.body.querySelectorAll("a")).toHaveLength(0);

        clickSpy.mockRestore();
    });
});

describe("cacheUtils — Persistent Offline Cache", () => {
    beforeEach(() => {
        clearGalleryCache();
    });

    it("saves, loads, and clears gallery cache entries", () => {
        expect(loadGalleryCache()).toBeNull();
        const saved = saveGalleryCache([{ src: "https://images.amplenote.com/1.png" }], "2026-12-22T12:00:00Z");
        expect(saved.items).toHaveLength(1);
        expect(loadGalleryCache()).toEqual(saved);
        clearGalleryCache();
        expect(loadGalleryCache()).toBeNull();
    });

    it("retries with a trimmed payload on QuotaExceededError and flags degraded", () => {
        const StorageCtor = globalThis.Storage;
        const originalSetItem = StorageCtor.prototype.setItem;
        let calls = 0;
        StorageCtor.prototype.setItem = function (k, v) {
            calls += 1;
            if (calls === 1) {
                const err = new Error("quota");
                err.name = "QuotaExceededError";
                throw err;
            }
            return originalSetItem.call(this, k, v);
        };
        try {
            const saved = saveGalleryCache(
                [{ src: "https://images.amplenote.com/1.png", tagsList: ["a", "b"], href: "https://images.amplenote.com/1.png" }],
                "2026-12-22T12:00:00Z"
            );
            expect(saved.degraded).toBe(true);
        } finally {
            StorageCtor.prototype.setItem = originalSetItem;
        }
    });

    it("removeDuplicates keys gallery items on noteUuid|src|caption regardless of field order", () => {
        const a = { src: "https://x/1.png", noteUuid: "n1", caption: "c", extra: 1 };
        const b = { caption: "c", noteUuid: "n1", src: "https://x/1.png", extra: 2 };
        const c = { src: "https://x/1.png", noteUuid: "n2", caption: "c" };
        expect(removeDuplicates([a, b, c])).toEqual([a, c]);
    });
});
