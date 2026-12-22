import { describe, it, expect, jest } from "@jest/globals";
import plugin from "../gallery.js";
import { SETTINGS_KEYS } from "../lib/constants.js";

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
        settings: {},
        context: { pluginUUID: "plugin-uuid-123" },
        ...overrides,
    };
}

describe("gallery entry point — Happy Path", () => {
    it("exports List!, Download!, Viewer! appOptions and renderEmbed", () => {
        expect(typeof plugin.appOption["List!"]).toBe("function");
        expect(typeof plugin.appOption["Download!"]).toBe("function");
        expect(typeof plugin.appOption["Viewer!"]).toBe("function");
        expect(typeof plugin.renderEmbed).toBe("function");
    });
});

describe("gallery feature handlers — Regression & Edge Cases", () => {
    it("List! returns cleanly when user cancels prompt", async () => {
        const app = createMockApp({ prompt: jest.fn().mockResolvedValue(null) });
        await plugin.appOption["List!"](app);
        expect(app.alert).not.toHaveBeenCalled();
        expect(app.filterNotes).not.toHaveBeenCalled();
    });

    it("Download! returns cleanly when user cancels prompt", async () => {
        const app = createMockApp({ prompt: jest.fn().mockResolvedValue(null) });
        await plugin.appOption["Download!"](app);
        expect(app.alert).not.toHaveBeenCalled();
        expect(app.filterNotes).not.toHaveBeenCalled();
    });

    it("Viewer! returns cleanly when user cancels prompt", async () => {
        const app = createMockApp({ prompt: jest.fn().mockResolvedValue(null) });
        await plugin.appOption["Viewer!"](app);
        expect(app.alert).not.toHaveBeenCalled();
    });

    it("Viewer! alerts when no collection option is selected (fixes !noteOrAll === 1 bug)", async () => {
        const app = createMockApp({ prompt: jest.fn().mockResolvedValue([undefined, null]) });
        await plugin.appOption["Viewer!"](app);
        expect(app.alert).toHaveBeenCalledTimes(1);
    });

    it("renderEmbed handles unset Viewer setting gracefully without throwing", async () => {
        const app = createMockApp({
            settings: { [SETTINGS_KEYS.VIEWER_ALL_IMGS]: undefined },
            filterNotes: jest.fn().mockResolvedValue([]),
        });
        const html = await plugin.renderEmbed(app);
        expect(html).toContain("<!DOCTYPE html>");
        expect(app.filterNotes).toHaveBeenCalledWith({ group: "^vault" });
    });
});
