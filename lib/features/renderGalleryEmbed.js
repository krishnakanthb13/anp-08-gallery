import {
    scanNotesImages,
    setPluginStatus,
    navigateToNote,
} from "../api.js";
import { loadGalleryCache, saveGalleryCache, clearGalleryCache } from "../utils/index.js";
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
    const normalizeTagArg = (value) => Array.isArray(value)
        ? value.filter((item) => typeof item === "string").join(",")
        : typeof value === "string" ? value : "";
    const noteUuid = typeof args?.noteUuid === "string" ? args.noteUuid : "";
    const tagNamesOr = normalizeTagArg(args?.tagNamesOr);
    const tagNamesAnd = normalizeTagArg(args?.tagNamesAnd);
    const allImages = args?.allImages !== false;
    const isScoped = Boolean(noteUuid || tagNamesOr || tagNamesAnd);

    let items = [];
    let refreshedAt = "";
    let noteCount = 0;
    let failedCount = 0;
    let title = "Amplenote Gallery";
    let loadMode = "scan";
    let scanError = "";
    let cacheDegraded = false;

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
                failedCount: cached.failedCount || 0,
                cacheDegraded: Boolean(cached.degraded),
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
        failedCount = scanResult.failedCount || 0;
        refreshedAt = new Date().toISOString();
        if (!isScoped) {
            const saved = saveGalleryCache(items, refreshedAt);
            cacheDegraded = Boolean(saved.degraded);
        } else if (noteUuid) {
            title = "Note Gallery";
        }
    } catch (err) {
        console.error("[Gallery] renderEmbed scan failed:", err);
        scanError = err?.message || String(err);
        const fallback = loadGalleryCache();
        if (fallback && Array.isArray(fallback.items) && fallback.items.length) {
            items = fallback.items;
            refreshedAt = fallback.refreshedAt || "";
            loadMode = "cache";
            scanError = "";
            cacheDegraded = Boolean(fallback.degraded);
        } else {
            loadMode = "error";
        }
    } finally {
        setPluginStatus(app, "");
    }

    return buildGalleryHtml(items, {
        view: "fullscreen",
        refreshedAt,
        isEmbed: true,
        title,
        loadMode,
        noteCount,
        failedCount,
        scanError,
        scoped: isScoped,
        cacheDegraded,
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
            const { items, noteCount, failedCount } = await scanNotesImages(app, { allImages: true });
            const refreshedAt = new Date().toISOString();
            const saved = saveGalleryCache(items, refreshedAt);
            return { items, refreshedAt, noteCount, failedCount: failedCount || 0, cacheDegraded: Boolean(saved.degraded) };
        } finally {
            setPluginStatus(app, "");
        }
    }

    if (action === "clearCache") {
        clearGalleryCache();
        return { ok: true };
    }

    if (action === "openNote" && typeof payload === "string" && payload) {
        await navigateToNote(app, payload);
        return { ok: true };
    }

    return { ok: false, reason: `Unknown action: ${String(action)}` };
}
