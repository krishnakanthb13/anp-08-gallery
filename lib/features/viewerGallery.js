import {
    openFullScreenViewer,
    setPluginStatus,
    showAlert,
    appendAuditReport,
} from "../api.js";
import { getCurrentDateTime } from "../utils/index.js";

/**
 * Escape Markdown characters that could break audit report formatting.
 * @param {string} text - Raw audit value.
 * @returns {string} - Escaped single-line string.
 */
function escapeAuditText(text) {
    return String(text || "").replace(/([\\[\]()])/g, "\\$1").replace(/\n/g, " ");
}

/**
 * Open the interactive Gallery in Amplenote's Full Screen embed viewer and log an audit entry.
 * @param {object} app
 * @param {object} [options={}]
 * @returns {Promise<void>}
 */
export async function openGalleryFullScreen(app, options = {}) {
    setPluginStatus(
        app,
        "Loading gallery… This may take time based on your system speed and number of notes."
    );
    try {
        try {
            await openFullScreenViewer(app, options);
        } catch (err) {
            console.error("[Gallery] Failed to open Full Screen Viewer:", err);
            await showAlert(app, `Failed to open Gallery Full Screen Viewer: ${err?.message || err}`);
            return;
        }

        try {
            const { YYYYMMDD, HHMMSS } = getCurrentDateTime();
            const scope = options.noteUuid ? `Single Note (${escapeAuditText(options.noteUuid)})` : "All Notes (Cached)";
            await appendAuditReport(
                app,
                `\n- **Gallery Option:** Full Screen Viewer, **Scope:** ${scope}, **At:** ${YYYYMMDD}_${HHMMSS}.\n`
            );
        } catch (err) {
            console.error("[Gallery] Viewer opened but audit logging failed:", err);
        }
    } finally {
        setPluginStatus(app, "");
    }
}

/**
 * Open Full Screen Gallery scoped to a single note's images (for noteOption).
 * @param {object} app
 * @param {string} noteUUID
 * @returns {Promise<void>}
 */
export function openNoteGalleryFullScreen(app, noteUUID) {
    return openGalleryFullScreen(app, { noteUuid: noteUUID });
}
