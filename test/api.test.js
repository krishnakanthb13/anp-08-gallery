import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
    getNoteContent,
    replaceNoteContent,
    insertNoteContent,
    findNoteByUuid,
    navigateToNote,
    getSetting,
    getPluginUuid,
    filterNotesByTags,
    getOrCreateNoteBySetting,
    appendAuditReport,
} from "../lib/api.js";
import { SETTINGS_KEYS, AUDIT_NOTE_NAME, REPORT_TAG } from "../lib/constants.js";

function createMockApp(overrides = {}) {
    return {
        getNoteContent: jest.fn(),
        createNote: jest.fn(),
        replaceNoteContent: jest.fn(),
        insertNoteContent: jest.fn(),
        findNote: jest.fn(),
        filterNotes: jest.fn(),
        setSetting: jest.fn(),
        navigate: jest.fn(),
        settings: {},
        context: { pluginUUID: "plugin-uuid-123" },
        ...overrides,
    };
}

describe("api — Happy Path", () => {
    let app;
    beforeEach(() => {
        app = createMockApp();
    });

    it("reads settings and plugin UUID safely", () => {
        app.settings["k"] = "v";
        expect(getSetting(app, "k")).toBe("v");
        expect(getPluginUuid(app)).toBe("plugin-uuid-123");
    });

    it("filterNotesByTags queries OR and AND tags and deduplicates notes", async () => {
        const noteA = { uuid: "a" };
        const noteB = { uuid: "b" };
        app.filterNotes
            .mockResolvedValueOnce([noteA])
            .mockResolvedValueOnce([noteA, noteB])
            .mockResolvedValueOnce([noteB]);

        const result = await filterNotesByTags(app, "tag1, tag2", "tag3");
        expect(app.filterNotes).toHaveBeenCalledTimes(3);
        expect(result).toEqual([noteA, noteB]);
    });

    it("getOrCreateNoteBySetting returns existing UUID without creating a note", async () => {
        app.settings[SETTINGS_KEYS.VIEWER_UUID] = "existing-uuid";
        const uuid = await getOrCreateNoteBySetting(app, SETTINGS_KEYS.VIEWER_UUID, "Viewer", REPORT_TAG);
        expect(uuid).toBe("existing-uuid");
        expect(app.createNote).not.toHaveBeenCalled();
    });

    it("getOrCreateNoteBySetting creates and stores UUID when missing", async () => {
        app.createNote.mockResolvedValueOnce("new-uuid");
        const uuid = await getOrCreateNoteBySetting(app, SETTINGS_KEYS.VIEWER_UUID, "Viewer", REPORT_TAG);
        expect(uuid).toBe("new-uuid");
        expect(app.setSetting).toHaveBeenCalledWith(SETTINGS_KEYS.VIEWER_UUID, "new-uuid");
    });

    it("appendAuditReport creates audit note if absent and inserts report content", async () => {
        app.createNote.mockResolvedValueOnce("audit-uuid");
        const uuid = await appendAuditReport(app, "- entry");
        expect(uuid).toBe("audit-uuid");
        expect(app.createNote).toHaveBeenCalledWith(AUDIT_NOTE_NAME, REPORT_TAG);
        expect(app.insertNoteContent).toHaveBeenCalledWith({ uuid: "audit-uuid" }, "- entry");
    });
});

describe("api — Error Handling & Validation", () => {
    it("throws on missing/invalid UUID for getNoteContent, replaceNoteContent, insertNoteContent, navigateToNote", async () => {
        const app = createMockApp();
        await expect(getNoteContent(app, "")).rejects.toThrow("valid note UUID");
        await expect(replaceNoteContent(app, null, "x")).rejects.toThrow("valid note UUID");
        await expect(insertNoteContent(app, undefined, "x")).rejects.toThrow("valid note UUID");
        await expect(navigateToNote(app, "")).rejects.toThrow("valid note UUID");
    });

    it("findNoteByUuid returns null for empty UUID without calling app.findNote", async () => {
        const app = createMockApp();
        expect(await findNoteByUuid(app, "")).toBeNull();
        expect(app.findNote).not.toHaveBeenCalled();
    });

    it("getSetting and getPluginUuid handle nullish app gracefully", () => {
        expect(getSetting(null, "key")).toBeUndefined();
        expect(getPluginUuid(null)).toBeUndefined();
    });
});
