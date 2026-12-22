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

    it("exports Full Screen, List!, Download!, noteOption, renderEmbed, and onEmbedCall (no Peek Viewer)", () => {
        expect(plugin.appOption["Gallery (Peek Viewer)"]).toBeUndefined();
        expect(typeof plugin.appOption["Gallery (Full Screen)"]).toBe("function");
        expect(typeof plugin.appOption["List!"]).toBe("function");
        expect(typeof plugin.appOption["Download!"]).toBe("function");
        expect(typeof plugin.noteOption["Open Images in Gallery"].run).toBe("function");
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

    it("Gallery (Full Screen) opens full-screen embed and logs audit entry", async () => {
        const app = createMockApp();
        await plugin.appOption["Gallery (Full Screen)"](app);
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
        expect(app.filterNotes).toHaveBeenCalledTimes(1);

        const secondHtml = await plugin.renderEmbed(app, { view: "fullscreen" });
        expect(secondHtml).toContain("pic1.png");
        expect(app.filterNotes).toHaveBeenCalledTimes(1);
    });

    it("onEmbedCall refresh rescans notes and openNote navigates cleanly", async () => {
        const app = createMockApp({
            filterNotes: jest.fn().mockResolvedValue([{ uuid: "n1", name: "Doc", tags: [] }]),
            getNoteContent: jest.fn().mockResolvedValue("![a](https://images.amplenote.com/a.png)"),
        });
        const refreshed = await plugin.onEmbedCall(app, "refresh");
        expect(refreshed.items).toHaveLength(1);
        expect(refreshed.refreshedAt).toBeTruthy();

        const navRes = await plugin.onEmbedCall(app, "openNote", "n1");
        expect(navRes).toEqual({ ok: true });
        expect(app.navigate).toHaveBeenCalledWith("https://www.amplenote.com/notes/n1");
    });

    it("List! writes summary stats (AN/EXT counts) and optionally opens Full Screen Viewer", async () => {
        const app = createMockApp({
            prompt: jest.fn().mockResolvedValue(["photos", "", true, true, false, true]),
            filterNotes: jest.fn().mockResolvedValue([
                { uuid: "n1", name: "Album", tags: ["photos"], created: Date.now(), updated: Date.now() },
            ]),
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

    it("onEmbedCall returns ok: false for unknown actions", async () => {
        const app = createMockApp();
        const res = await plugin.onEmbedCall(app, "switchView", "peek");
        expect(res.ok).toBe(false);
    });
});
