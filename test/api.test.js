import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
    getNoteContent,
    replaceNoteContent,
    insertNoteContent,
    findNoteByUuid,
    navigateToNote,
    getSetting,
    setSetting,
    getPluginUuid,
    filterNotesByTags,
    getOrCreateNoteBySetting,
    appendAuditReport,
    openFullScreenViewer,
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
        openSidebarEmbed: jest.fn().mockResolvedValue(true),
        openEmbed: jest.fn().mockResolvedValue(true),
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

    it("filterNotesByTags intersects OR results with the AND tag (true AND semantics)", async () => {
        const noteA = { uuid: "a" };
        const noteB = { uuid: "b" };
        const noteC = { uuid: "c" };
        app.filterNotes
            .mockResolvedValueOnce([noteA, noteB])
            .mockResolvedValueOnce([noteB, noteC]);

        const result = await filterNotesByTags(app, "tag1", "tag2");
        expect(result.map((n) => n.uuid)).toEqual(["b"]);
        expect(app.findNote).not.toHaveBeenCalled();
    });

    it("filterNotesByTags unions multiple OR tags and deduplicates", async () => {
        const noteA = { uuid: "a" };
        const noteB = { uuid: "b" };
        app.filterNotes
            .mockResolvedValueOnce([noteA])
            .mockResolvedValueOnce([noteA, noteB]);

        const result = await filterNotesByTags(app, "tag1, tag2", "");
        expect(result.map((n) => n.uuid).sort()).toEqual(["a", "b"]);
    });

    it("filterNotesByTags normalizes array tags and intersects every AND tag", async () => {
        app.filterNotes
            .mockResolvedValueOnce([{ uuid: "a" }, { uuid: "b" }])
            .mockResolvedValueOnce([{ uuid: "b" }, { uuid: "c" }])
            .mockResolvedValueOnce([{ uuid: "b" }, { uuid: "c" }])
            .mockResolvedValueOnce([{ uuid: "c" }, { uuid: "d" }]);

        const result = await filterNotesByTags(app, ["tag1", "tag2"], ["tag3", "tag4"]);
        expect(app.filterNotes).toHaveBeenNthCalledWith(1, { tag: "tag1" });
        expect(app.filterNotes).toHaveBeenNthCalledWith(2, { tag: "tag2" });
        expect(app.filterNotes).toHaveBeenNthCalledWith(3, { tag: "tag3" });
        expect(app.filterNotes).toHaveBeenNthCalledWith(4, { tag: "tag4" });
        expect(result.map((n) => n.uuid)).toEqual(["c"]);
    });

    it("filterNotesByTags falls back to vault notes when no tags are provided", async () => {
        app.filterNotes.mockResolvedValueOnce([{ uuid: "v1" }]);
        const result = await filterNotesByTags(app, "", "");
        expect(app.filterNotes).toHaveBeenCalledWith({ group: "^vault" });
        expect(result).toEqual([{ uuid: "v1" }]);
    });

    it("getOrCreateNoteBySetting returns existing UUID without creating a note", async () => {
        app.settings[SETTINGS_KEYS.AUDIT_UUID] = "existing-uuid";
        app.findNote.mockResolvedValue({ uuid: "existing-uuid" });
        const uuid = await getOrCreateNoteBySetting(app, SETTINGS_KEYS.AUDIT_UUID, AUDIT_NOTE_NAME, REPORT_TAG);
        expect(uuid).toBe("existing-uuid");
        expect(app.createNote).not.toHaveBeenCalled();
    });

    it("getOrCreateNoteBySetting recreates the note when the stored UUID is dead", async () => {
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        app.settings[SETTINGS_KEYS.AUDIT_UUID] = "dead-uuid";
        app.findNote.mockResolvedValue(null);
        app.createNote.mockResolvedValueOnce("fresh-uuid");
        const uuid = await getOrCreateNoteBySetting(app, SETTINGS_KEYS.AUDIT_UUID, AUDIT_NOTE_NAME, REPORT_TAG);
        expect(uuid).toBe("fresh-uuid");
        expect(app.setSetting).toHaveBeenCalledWith(SETTINGS_KEYS.AUDIT_UUID, "fresh-uuid");
        warnSpy.mockRestore();
    });

    it("getOrCreateNoteBySetting propagates lookup failures instead of creating a duplicate audit note", async () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        app.settings[SETTINGS_KEYS.AUDIT_UUID] = "existing-uuid";
        app.findNote.mockRejectedValueOnce(new Error("network down"));
        await expect(
            getOrCreateNoteBySetting(app, SETTINGS_KEYS.AUDIT_UUID, AUDIT_NOTE_NAME, REPORT_TAG)
        ).rejects.toThrow("network down");
        expect(app.createNote).not.toHaveBeenCalled();
        expect(app.setSetting).not.toHaveBeenCalled();
        errorSpy.mockRestore();
    });

    it("getOrCreateNoteBySetting throws when createNote returns no UUID", async () => {
        app.createNote.mockResolvedValueOnce("");
        await expect(
            getOrCreateNoteBySetting(app, SETTINGS_KEYS.AUDIT_UUID, AUDIT_NOTE_NAME, REPORT_TAG)
        ).rejects.toThrow("no UUID");
        expect(app.setSetting).not.toHaveBeenCalled();
    });

    it("appendAuditReport creates audit note if absent and inserts report content", async () => {
        app.createNote.mockResolvedValueOnce("audit-uuid");
        const uuid = await appendAuditReport(app, "- entry");
        expect(uuid).toBe("audit-uuid");
        expect(app.createNote).toHaveBeenCalledWith(AUDIT_NOTE_NAME, REPORT_TAG);
        expect(app.insertNoteContent).toHaveBeenCalledWith({ uuid: "audit-uuid" }, "- entry");
    });

    it("openFullScreenViewer uses openEmbed and navigates to plugin embed URL", async () => {
        await openFullScreenViewer(app, { tagNamesOr: "photos" });
        expect(app.openEmbed).toHaveBeenCalledWith({ view: "fullscreen", tagNamesOr: "photos" });
        expect(app.navigate).toHaveBeenCalledWith("https://www.amplenote.com/notes/plugins/plugin-uuid-123");
    });
});

describe("api — Error Handling & Validation", () => {
    it("throws on missing/invalid UUID for note operations", async () => {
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

    it("findNoteByUuid propagates host lookup failures (only null means missing)", async () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        const app = createMockApp();
        app.findNote.mockRejectedValueOnce(new Error("network down"));
        await expect(findNoteByUuid(app, "note-1")).rejects.toThrow("network down");
        errorSpy.mockRestore();
    });

    it("setSetting skips gracefully when host runtime omits app.setSetting", async () => {
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        const app = createMockApp({ setSetting: undefined });
        await expect(setSetting(app, "k", "v")).resolves.toBeUndefined();
        warnSpy.mockRestore();
    });

    it("getSetting and getPluginUuid handle nullish app gracefully", () => {
        expect(getSetting(null, "key")).toBeUndefined();
        expect(getPluginUuid(null)).toBeUndefined();
    });
});
