import {
    openFullScreenViewer,
    setPluginStatus,
    showAlert,
    appendAuditReport,
} from "../api.js";
import { getCurrentDateTime } from "../utils/index.js";

/**
 * Open the interactive Gallery in Amplenote's Full Screen embed viewer and log an audit entry.
 * @param {object} app
 * @param {object} [options={}]
 * @returns {Promise<void>}
 */
export async function openGalleryFullScreen(app, options = {}) {
    try {
        setPluginStatus(
            app,
            "Loading gallery… This may take time based on your system speed and number of notes."
        );
        await openFullScreenViewer(app, options);
        const { YYMMDD, HHMMSS } = getCurrentDateTime();
        const scope = options.noteUuid ? `Single Note (${options.noteUuid})` : "All Notes (Cached)";
        await appendAuditReport(
            app,
            `\n- **Gallery Option:** Full Screen Viewer, **Scope:** ${scope}, **At:** ${YYMMDD}_${HHMMSS}.\n`
        );
    } catch (err) {
        console.error("[Gallery] Failed to open Full Screen Viewer:", err);
        await showAlert(app, `Failed to open Gallery Full Screen Viewer: ${err?.message || err}`);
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
