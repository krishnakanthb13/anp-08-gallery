import { describe, it, expect } from "@jest/globals";
import { formatDateTime, getCurrentDateTime } from "../lib/utils/dateUtils.js";

describe("formatDateTime — Happy Path", () => {
    it("formats an ISO date string into a non-empty locale string", () => {
        const formatted = formatDateTime("2026-12-22T10:30:00Z");
        expect(typeof formatted).toBe("string");
        expect(formatted.length).toBeGreaterThan(0);
        expect(formatted).not.toBe("Invalid Date");
    });

    it("formats a numeric timestamp", () => {
        const formatted = formatDateTime(Date.UTC(2025, 0, 15, 12, 0, 0));
        expect(formatted).not.toBe("Invalid Date");
    });
});

describe("formatDateTime — Edge Cases", () => {
    it("returns 'Invalid Date' for unparseable input", () => {
        expect(formatDateTime("not-a-date")).toBe("Invalid Date");
    });
});

describe("getCurrentDateTime — Happy Path", () => {
    it("returns YYMMDD and HHMMSS strings with 8 and 6 digits", () => {
        const { YYMMDD, HHMMSS } = getCurrentDateTime();
        expect(YYMMDD).toMatch(/^\d{8}$/);
        expect(HHMMSS).toMatch(/^\d{6}$/);
    });
});
