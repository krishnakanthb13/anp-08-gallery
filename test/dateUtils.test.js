import { describe, it, expect, jest } from "@jest/globals";
import { formatDateTime, getCurrentDateTime } from "../lib/utils/dateUtils.js";

describe("formatDateTime — Happy Path", () => {
    it("formats an ISO date string into DD MMM YYYY - HH:MM:SS AM/PM", () => {
        const formatted = formatDateTime("2026-12-22T10:30:00Z");
        expect(formatted).toMatch(/^\d{2} [A-Z][a-z]{2} \d{4} - \d{2}:\d{2}:\d{2} (AM|PM)$/);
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
    it("returns YYYYMMDD and HHMMSS strings with 8 and 6 digits", () => {
        const { YYYYMMDD, HHMMSS } = getCurrentDateTime();
        expect(YYYYMMDD).toMatch(/^\d{8}$/);
        expect(HHMMSS).toMatch(/^\d{6}$/);
    });

    it("zero-pads single-digit month/day/hour/min/sec at midnight edges", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date(2026, 0, 5, 0, 4, 9));
        const { YYYYMMDD, HHMMSS } = getCurrentDateTime();
        expect(YYYYMMDD).toBe("20260105");
        expect(HHMMSS).toBe("000409");
        jest.useRealTimers();
    });
});
