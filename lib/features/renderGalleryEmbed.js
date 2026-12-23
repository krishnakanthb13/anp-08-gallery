import {
    scanNotesImages,
    setPluginStatus,
    navigateToNote,
} from "../api.js";
import { loadGalleryCache, saveGalleryCache } from "../utils/index.js";
import { buildGalleryHtml } from "../htmlBuilder.js";

/**
 * Handler for renderEmbed.
 * Loads instantly from browser/memory cache when opening the full gallery,
 * or scans scoped notes when noteUuid/tags are supplied.
 * @param {object} app
 * @param {object} [args={}]
 * @returns {Promise<string>}
 */
export async function renderGalleryEmbed(app, args = {}) {
    const noteUuid = typeof args?.noteUuid === "string" ? args.noteUuid : "";
    const tagNamesOr = typeof args?.tagNamesOr === "string" ? args.tagNamesOr : "";
    const tagNamesAnd = typeof args?.tagNamesAnd === "string" ? args.tagNamesAnd : "";
    const allImages = args?.allImages !== false;
    const isScoped = Boolean(noteUuid || tagNamesOr || tagNamesAnd);

    let items = [];
    let refreshedAt = "";
    let noteCount = 0;
    let title = "Amplenote Gallery";

    if (!isScoped && !args?.refresh) {
        const cached = loadGalleryCache();
        if (cached && Array.isArray(cached.items)) {
            items = cached.items;
            refreshedAt = cached.refreshedAt || "";
            return buildGalleryHtml(items, {
                view: "fullscreen",
                refreshedAt,
                isEmbed: true,
                title,
                loadMode: "cache",
            });
        }
    }

    setPluginStatus(
        app,
        "Scanning notes for gallery images… This may take time based on your system speed and number of notes."
    );
    try {
        const scanResult = await scanNotesImages(app, { noteUuid, tagNamesOr, tagNamesAnd, allImages });
        items = scanResult.items;
        noteCount = scanResult.noteCount || 0;
        refreshedAt = new Date().toISOString();
        if (!isScoped) {
            saveGalleryCache(items, refreshedAt);
        } else if (noteUuid) {
            title = "Note Gallery";
        }
    } catch (err) {
        console.error("[Gallery] renderEmbed scan failed:", err);
        const fallback = loadGalleryCache();
        if (fallback) {
            items = fallback.items;
            refreshedAt = fallback.refreshedAt || "";
        }
    } finally {
        setPluginStatus(app, "");
    }

    return buildGalleryHtml(items, {
        view: "fullscreen",
        refreshedAt,
        isEmbed: true,
        title,
        loadMode: "scan",
        noteCount,
    });
}

/**
 * Handler for onEmbedCall RPCs sent from the interactive Gallery HTML UI.
 * @param {object} app
 * @param {string} action
 * @param {*} payload
 * @returns {Promise<*>}
 */
export async function handleEmbedCall(app, action, payload) {
    if (action === "refresh") {
        setPluginStatus(
            app,
            "Refreshing gallery cache… This may take time based on your system speed and number of notes."
        );
        try {
            const { items, noteCount } = await scanNotesImages(app, { allImages: true });
            const refreshedAt = new Date().toISOString();
            saveGalleryCache(items, refreshedAt);
            return { items, refreshedAt, noteCount };
        } finally {
            setPluginStatus(app, "");
        }
    }

    if (action === "openNote" && typeof payload === "string" && payload) {
        await navigateToNote(app, payload);
        return { ok: true };
    }

    return { ok: false, reason: `Unknown action: ${String(action)}` };
}
