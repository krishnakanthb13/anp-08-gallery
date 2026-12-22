import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { removeDuplicates, downloadTextFile } from "../lib/utils/dataUtils.js";

describe("removeDuplicates — Happy Path", () => {
    it("removes duplicate objects while preserving first-seen order", () => {
        const input = [
            { id: 1, url: "a" },
            { id: 2, url: "b" },
            { id: 1, url: "a" },
        ];
        expect(removeDuplicates(input)).toEqual([
            { id: 1, url: "a" },
            { id: 2, url: "b" },
        ]);
    });
});

describe("removeDuplicates — Edge Cases", () => {
    it("returns an empty array for an empty input", () => {
        expect(removeDuplicates([])).toEqual([]);
    });

    it("treats objects with different property values as distinct", () => {
        const input = [{ url: "a", caption: "1" }, { url: "a", caption: "2" }];
        expect(removeDuplicates(input)).toHaveLength(2);
    });
});

describe("downloadTextFile — Happy Path & Cleanup Regression", () => {
    let originalCreateObjectURL;
    let originalRevokeObjectURL;

    beforeEach(() => {
        originalCreateObjectURL = global.URL.createObjectURL;
        originalRevokeObjectURL = global.URL.revokeObjectURL;
        global.URL.createObjectURL = jest.fn(() => "blob:mock-url");
        global.URL.revokeObjectURL = jest.fn();
    });

    afterEach(() => {
        global.URL.createObjectURL = originalCreateObjectURL;
        global.URL.revokeObjectURL = originalRevokeObjectURL;
    });

    it("creates a timestamped download link, clicks it, removes it, and revokes the blob URL", () => {
        const clickSpy = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
        downloadTextFile("hello", "Gallery_JSON.json", { YYMMDD: "20261222", HHMMSS: "190000" });

        expect(global.URL.createObjectURL).toHaveBeenCalledTimes(1);
        expect(clickSpy).toHaveBeenCalledTimes(1);
        expect(global.URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
        expect(document.body.querySelectorAll("a")).toHaveLength(0);

        clickSpy.mockRestore();
    });
});
