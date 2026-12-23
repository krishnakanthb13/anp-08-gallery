/**
 * @jest-environment jsdom
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import plugin from "../gallery.js";
import { clearGalleryCache } from "../lib/utils/cacheUtils.js";

function createMockApp(overrides = {}) {
    return {
        prompt: jest.fn(),
        alert: jest.fn(),
        filterNotes: jest.fn().mockResolvedValue([]),
        findNote: jest.fn().mockResolvedValue(null),
        getNoteContent: jest.fn().mockResolvedValue(""),
        createNote: jest.fn().mockResolvedValue("new-uuid"),
        replaceNoteContent: jest.fn().mockResolvedValue(undefined),
        insertNoteContent: jest.fn().mockResolvedValue(undefined),
        setSetting: jest.fn().mockResolvedValue(undefined),
        navigate: jest.fn().mockResolvedValue(undefined),
        openSidebarEmbed: jest.fn().mockResolvedValue(true),
        openEmbed: jest.fn().mockResolvedValue(true),
        settings: {},
        context: { pluginUUID: "plugin-uuid-123" },
        ...overrides,
    };
}

describe("gallery entry point — Happy Path", () => {
    beforeEach(() => {
        clearGalleryCache();
    });

    it("exports Viewer! (Full Screen), List!, Download!, noteOption, renderEmbed, and onEmbedCall (no Peek Viewer)", () => {
        expect(plugin.appOption["Gallery (Peek Viewer)"]).toBeUndefined();
        expect(typeof plugin.appOption["Viewer! (Full Screen)"]).toBe("function");
        expect(typeof plugin.appOption["List!"]).toBe("function");
        expect(typeof plugin.appOption["Download!"]).toBe("function");
        expect(plugin.noteOption["Open Images in Gallery"].run).toBeDefined();
        expect(typeof plugin.renderEmbed).toBe("function");
        expect(typeof plugin.onEmbedCall).toBe("function");
    });
});

describe("gallery feature handlers — Regression & Integration", () => {
    beforeEach(() => {
        clearGalleryCache();
    });

    it("List! and Download! return cleanly when user cancels prompt", async () => {
        const app = createMockApp({ prompt: jest.fn().mockResolvedValue(null) });
        await plugin.appOption["List!"](app);
        await plugin.appOption["Download!"](app);
        expect(app.alert).not.toHaveBeenCalled();
        expect(app.filterNotes).not.toHaveBeenCalled();
    });

    it("Viewer! (Full Screen) opens full-screen embed and logs audit entry", async () => {
        const app = createMockApp();
        await plugin.appOption["Viewer! (Full Screen)"](app);
        expect(app.openEmbed).toHaveBeenCalledWith({ view: "fullscreen" });
        expect(app.insertNoteContent).toHaveBeenCalled();
    });

    it("noteOption opens Full Screen Viewer scoped to the active noteUUID", async () => {
        const app = createMockApp();
        await plugin.noteOption["Open Images in Gallery"].run(app, "note-42");
        expect(app.openEmbed).toHaveBeenCalledWith({ view: "fullscreen", noteUuid: "note-42" });
    });

    it("renderEmbed scans once, caches, and serves subsequent opens from cache", async () => {
        const app = createMockApp({
            filterNotes: jest.fn().mockResolvedValue([{ uuid: "n1", name: "Trip", tags: ["travel"] }]),
            getNoteContent: jest.fn().mockResolvedValue("![pic](https://images.amplenote.com/pic1.png)\n> Beach"),
        });

        const firstHtml = await plugin.renderEmbed(app, { view: "fullscreen" });
        expect(firstHtml).toContain("pic1.png");
        expect(firstHtml).toContain('"loadMode":"scan"');
        expect(firstHtml).toContain('"noteCount":1');
        expect(app.filterNotes).toHaveBeenCalledTimes(1);

        const secondHtml = await plugin.renderEmbed(app, { view: "fullscreen" });
        expect(secondHtml).toContain("pic1.png");
        expect(secondHtml).toContain('"loadMode":"cache"');
        expect(app.filterNotes).toHaveBeenCalledTimes(1);
    });

    it("onEmbedCall refresh rescans notes and openNote navigates cleanly", async () => {
        const app = createMockApp({
            filterNotes: jest.fn().mockResolvedValue([{ uuid: "n1", name: "Doc", tags: [] }]),
            getNoteContent: jest.fn().mockResolvedValue("![a](https://images.amplenote.com/a.png)"),
        });
        const refreshed = await plugin.onEmbedCall(app, "refresh");
        expect(refreshed.items).toHaveLength(1);
        expect(refreshed.noteCount).toBe(1);
        expect(refreshed.refreshedAt).toBeTruthy();

        const navRes = await plugin.onEmbedCall(app, "openNote", "n1");
        expect(navRes).toEqual({ ok: true });
        expect(app.navigate).toHaveBeenCalledWith("https://www.amplenote.com/notes/n1");
    });

    it("List! writes summary stats (AN/EXT counts) and optionally opens Full Screen Viewer", async () => {
        const listNote = { uuid: "n1", name: "Album", tags: ["photos"], created: Date.now(), updated: Date.now() };
        const app = createMockApp({
            prompt: jest.fn().mockResolvedValue(["photos", "", true, true, false, true]),
            filterNotes: jest.fn().mockResolvedValue([listNote]),
            findNote: jest.fn().mockResolvedValue(listNote),
            getNoteContent: jest.fn().mockResolvedValue(
                "![an](https://images.amplenote.com/1.png)\n![ext](https://example.com/2.png)"
            ),
        });
        await plugin.appOption["List!"](app);
        const written = app.replaceNoteContent.mock.calls[0][1];
        expect(written).toContain("**Summary:** 2 image(s) across 1 note(s)");
        expect(written).toContain("**AN:** 1 | **EXT:** 1");
        expect(app.openEmbed).toHaveBeenCalledWith({
            view: "fullscreen",
            tagNamesOr: "photos",
            tagNamesAnd: "",
            allImages: true,
        });
    });

    it("Download! includes all notes when no tags are provided and requires Format", async () => {
        const appMissingFormat = createMockApp({
            prompt: jest.fn().mockResolvedValue(["", "", true, ""]),
        });
        await plugin.appOption["Download!"](appMissingFormat);
        expect(appMissingFormat.alert).toHaveBeenCalledWith("Note: 'Format' must be provided.");
        expect(appMissingFormat.filterNotes).not.toHaveBeenCalled();

        const originalCreate = global.URL.createObjectURL;
        const originalRevoke = global.URL.revokeObjectURL;
        global.URL.createObjectURL = jest.fn(() => "blob:mock-download");
        global.URL.revokeObjectURL = jest.fn();
        jest.useFakeTimers();
        try {
            const appNoTags = createMockApp({
                prompt: jest.fn().mockResolvedValue(["", "", true, "markdown"]),
                filterNotes: jest.fn().mockResolvedValue([]),
            });
            await plugin.appOption["Download!"](appNoTags);
            expect(appNoTags.prompt.mock.calls[0][0]).toContain("Leave both Tag fields empty to include all notes");
            expect(appNoTags.alert).not.toHaveBeenCalled();
            expect(appNoTags.filterNotes).toHaveBeenCalledWith({ group: "^vault" });
            jest.advanceTimersByTime(1500);
        } finally {
            jest.useRealTimers();
            global.URL.createObjectURL = originalCreate;
            global.URL.revokeObjectURL = originalRevoke;
        }
    });

    it("Download! groups Markdown, JSON, and CSV outputs by note with headers and tags", async () => {
        const captured = [];
        const originalBlob = global.Blob;
        global.Blob = class MockBlob {
            constructor(parts, opts) {
                captured.push({ text: parts.join(""), type: opts?.type || "" });
            }
        };
        const originalCreate = global.URL.createObjectURL;
        const originalRevoke = global.URL.revokeObjectURL;
        global.URL.createObjectURL = jest.fn(() => "blob:mock-export");
        global.URL.revokeObjectURL = jest.fn();
        jest.useFakeTimers();

        try {
            const notes = [
                { uuid: "n1", name: "Trip", tags: ["travel", "summer"] },
            ];
            const content = "![a](https://images.amplenote.com/1.png)\n> Beach\n![b](https://images.amplenote.com/2.png)";

            for (const fmt of ["markdown", "json", "raw"]) {
                const app = createMockApp({
                    prompt: jest.fn().mockResolvedValue(["", "", true, fmt]),
                    filterNotes: jest.fn().mockResolvedValue(notes),
                    getNoteContent: jest.fn().mockResolvedValue(content),
                });
                await plugin.appOption["Download!"](app);
            }

            const [mdOut, jsonOut, csvOut] = captured;
            expect(mdOut.text).toContain("## [Trip](https://www.amplenote.com/notes/n1)");
            expect(mdOut.text).toContain("> **Tags:** travel, summer | **Images:** 2");
            expect(mdOut.text).toContain("![1.png](https://images.amplenote.com/1.png)\n> Beach");

            const parsedJson = JSON.parse(jsonOut.text);
            expect(parsedJson).toHaveLength(1);
            expect(parsedJson[0].noteName).toBe("Trip");
            expect(parsedJson[0].tags).toEqual(["travel", "summer"]);
            expect(parsedJson[0].imageCount).toBe(2);
            expect(parsedJson[0].images).toHaveLength(2);

            const csvLines = csvOut.text.trim().split("\n");
            expect(csvLines[0]).toBe("noteName,noteTags,imageIndex,source,noteLink,noteUrl,noteUuid,created,updated,imageUrl,imageName,caption");
            expect(csvLines).toHaveLength(3);
            expect(csvLines[1]).toContain('"Trip","travel, summer","1","Amplenote"');
            expect(csvLines[2]).toContain('"Trip","travel, summer","2","Amplenote"');

            jest.advanceTimersByTime(1500);
        } finally {
            jest.useRealTimers();
            global.Blob = originalBlob;
            global.URL.createObjectURL = originalCreate;
            global.URL.revokeObjectURL = originalRevoke;
        }
    });

    it("onEmbedCall returns ok: false for unknown actions", async () => {
        const app = createMockApp();
        const res = await plugin.onEmbedCall(app, "switchView", "peek");
        expect(res.ok).toBe(false);
    });

    it("onEmbedCall clearCache clears the stored gallery cache", async () => {
        const app = createMockApp({
            filterNotes: jest.fn().mockResolvedValue([{ uuid: "n1", name: "Doc", tags: [] }]),
            getNoteContent: jest.fn().mockResolvedValue("![a](https://images.amplenote.com/a.png)"),
        });
        await plugin.onEmbedCall(app, "refresh");
        const res = await plugin.onEmbedCall(app, "clearCache");
        expect(res).toEqual({ ok: true });
    });

    it("renderEmbed surfaces unreadable notes via failedCount and error loadMode on scan failure", async () => {
        const partialApp = createMockApp({
            filterNotes: jest.fn().mockResolvedValue([
                { uuid: "ok", name: "OK", tags: [] },
                { uuid: "bad", name: "Bad", tags: [] },
            ]),
            getNoteContent: jest.fn()
                .mockResolvedValueOnce("![a](https://images.amplenote.com/a.png)")
                .mockRejectedValueOnce(new Error("boom")),
        });
        const partialHtml = await plugin.renderEmbed(partialApp, { view: "fullscreen" });
        expect(partialHtml).toContain('"failedCount":1');

        clearGalleryCache();
        const failApp = createMockApp({
            filterNotes: jest.fn().mockRejectedValue(new Error("offline")),
        });
        const errorHtml = await plugin.renderEmbed(failApp, { view: "fullscreen" });
        expect(errorHtml).toContain('"loadMode":"error"');
        expect(errorHtml).toContain("Gallery Scan Failed");
    });

    it("renderEmbed accepts array tag args from List!/Download! and reports scoped scan", async () => {
        const app = createMockApp({
            filterNotes: jest.fn().mockResolvedValue([{ uuid: "n1", name: "Photos", tags: ["photos"] }]),
            getNoteContent: jest.fn().mockResolvedValue("![a](https://images.amplenote.com/a.png)"),
        });
        const html = await plugin.renderEmbed(app, {
            view: "fullscreen",
            tagNamesOr: ["photos", "travel"],
        });
        expect(app.filterNotes).toHaveBeenNthCalledWith(1, { tag: "photos" });
        expect(app.filterNotes).toHaveBeenNthCalledWith(2, { tag: "travel" });
        expect(html).toContain('"scoped":true');
        expect(html).toContain("Scoped scan completed");
    });

    it("renderEmbed surfaces degraded cache after a quota-trimmed save", async () => {
        const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        const StorageCtor = globalThis.Storage;
        const originalSetItem = StorageCtor.prototype.setItem;
        StorageCtor.prototype.setItem = function () {
            const err = new Error("quota");
            err.name = "QuotaExceededError";
            throw err;
        };
        try {
            const app = createMockApp({
                filterNotes: jest.fn().mockResolvedValue([{ uuid: "n1", name: "Doc", tags: [] }]),
                getNoteContent: jest.fn().mockResolvedValue("![a](https://images.amplenote.com/a.png)"),
            });
            const html = await plugin.renderEmbed(app, { view: "fullscreen" });
            expect(html).toContain('"cacheDegraded":true');
        } finally {
            StorageCtor.prototype.setItem = originalSetItem;
            clearGalleryCache();
            warnSpy.mockRestore();
        }
    });

    it("List! escapes Markdown link/table metacharacters in note names (table mode)", async () => {
        const listNote = {
            uuid: "n1",
            name: "A] | B\nC",
            tags: ["photos"],
            created: "2026-12-22T12:00:00Z",
            updated: "2026-12-22T12:00:00Z",
        };
        const app = createMockApp({
            prompt: jest.fn().mockResolvedValue(["photos", "", false, true, false, false]),
            filterNotes: jest.fn().mockResolvedValue([listNote]),
            getNoteContent: jest.fn().mockResolvedValue("![a](https://images.amplenote.com/a.png)"),
        });
        await plugin.appOption["List!"](app);
        const written = app.replaceNoteContent.mock.calls[0][1];
        expect(written).toContain("[A\\] \\| B C](https://www.amplenote.com/notes/n1)");
    });

    it("Viewer! (Full Screen) clears plugin status when opening fails", async () => {
        const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        const setStatus = jest.fn();
        const app = createMockApp({
            openEmbed: jest.fn().mockRejectedValue(new Error("boom")),
            context: { pluginUUID: "plugin-uuid-123", setStatus },
        });
        await plugin.appOption["Viewer! (Full Screen)"](app);
        expect(app.alert).toHaveBeenCalled();
        expect(setStatus).toHaveBeenLastCalledWith("");
        errorSpy.mockRestore();
    });

    it("setPluginStatus uses the documented app.context.setStatus API", async () => {
        const { setPluginStatus } = await import("../lib/api.js");
        const setStatus = jest.fn();
        setPluginStatus({ context: { setStatus } }, "hello");
        expect(setStatus).toHaveBeenCalledWith("hello");
        expect(() => setPluginStatus(null, "x")).not.toThrow();
    });
});
