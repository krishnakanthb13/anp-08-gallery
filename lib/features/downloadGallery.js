import {
    promptUser,
    showAlert,
    scanNotesImages,
    appendAuditReport,
    navigateToNote,
} from "../api.js";
import {
    getCurrentDateTime,
    sanitizeCSVCell,
    downloadTextFile,
} from "../utils/index.js";
import { buildGalleryHtml } from "../htmlBuilder.js";

/**
 * Handler for appOption["Download!"].
 * Reuses scanNotesImages() and exports in self-contained HTML, Markdown, JSON, or CSV-safe RAW format.
 * @param {object} app
 * @returns {Promise<void>}
 */
export async function downloadGallery(app) {
    const result = await promptUser(
        app,
        "Select Details on which you want to Download Images (Note: This will not create any new Images in Amplenote Domain — just uses the URL)",
        {
            inputs: [
                {
                    label: "Select Tags [OR] (Each tag is searched separately)",
                    type: "tags",
                    limit: 10,
                    placeholder: "Enter tag/'s' (Max 10)",
                },
                {
                    label: "Select Tags [AND] (Combined tag is searched)",
                    type: "tags",
                    limit: 10,
                    placeholder: "Enter tag/'s' (Max 10)",
                },
                {
                    label: "Include Non-Amplenote Images (Default: Only Amplenote Images)",
                    type: "checkbox",
                },
                {
                    label: "Select the format that you want to download in!",
                    type: "radio",
                    options: [
                        { label: "HTML Gallery Download (Recommended — Offline & Fast)", value: "html" },
                        { label: "Markdown Image Links", value: "markdown" },
                        { label: "Image Properties JSON", value: "json" },
                        { label: "Image Properties CSV / RAW File", value: "raw" },
                    ],
                },
            ],
        }
    );

    if (!result) {
        return;
    }

    const [tagNamesOr, tagNamesAnd, allImages, dwFormat] = result;
    if ((!tagNamesOr && !tagNamesAnd) || !dwFormat) {
        showAlert(app, "Note: At least one of Optional Items ('Tag OR', 'Tag AND') must be selected and 'Format' must be provided.");
        return;
    }

    const { items } = await scanNotesImages(app, { tagNamesOr, tagNamesAnd, allImages });
    const timestamp = getCurrentDateTime();
    const { YYMMDD, HHMMSS } = timestamp;

    if (dwFormat === "json") {
        const jsonEntries = items.map((it) => ({
            notetags: it.tags,
            source: it.isAmplenote ? "Amplenote" : "External",
            notelink: `[${it.noteName}](${it.noteUrl})`,
            noteurl: it.noteUrl,
            notename: it.noteName,
            noteuuid: it.noteUuid,
            notecreated: it.created,
            noteupdated: it.updated,
            imageurl: it.src,
            imagename: it.imageName,
            caption: it.caption,
        }));
        downloadTextFile(
            JSON.stringify(jsonEntries, null, 2),
            "Gallery_JSON.json",
            timestamp,
            "application/json;charset=utf-8"
        );
    } else if (dwFormat === "raw") {
        const header = "notetags,source,notelink,noteurl,notename,noteuuid,notecreated,noteupdated,imageurl,imagename,caption\n";
        const rows = items.map((it) =>
            [
                it.tags,
                it.isAmplenote ? "Amplenote" : "External",
                `[${it.noteName}](${it.noteUrl})`,
                it.noteUrl,
                it.noteName,
                it.noteUuid,
                it.created,
                it.updated,
                it.src,
                it.imageName,
                it.caption,
            ]
                .map((v) => `"${sanitizeCSVCell(v)}"`)
                .join(",") + "\n"
        );
        downloadTextFile(header + rows.join(""), "Gallery_Raw_Template.csv", timestamp, "text/csv;charset=utf-8");
    } else if (dwFormat === "markdown") {
        const md = items.map((it) => `![${it.imageName || it.noteName}](${it.src})\n`).join("");
        downloadTextFile(md, "Gallery_Markdown_Data.md", timestamp, "text/markdown;charset=utf-8");
    } else if (dwFormat === "html") {
        const htmlTemplate = buildGalleryHtml(items, {
            view: "standalone",
            refreshedAt: new Date().toISOString(),
            isEmbed: false,
            title: `Gallery Export ${YYMMDD}_${HHMMSS}`,
        });
        downloadTextFile(htmlTemplate, "Gallery_HTML.html", timestamp, "text/html;charset=utf-8");
    }

    const auditReport = `
- **Gallery Option:** Download!, **Inputs:** [Tags(OR): ${tagNamesOr}; Tags(AND): ${tagNamesAnd}; All-Images: ${allImages}; Format: ${dwFormat};], **Filename:** Starts with At => **At:** ${YYMMDD}_${HHMMSS}.

`;
    const auditnoteUUID = await appendAuditReport(app, auditReport);
    await navigateToNote(app, auditnoteUUID);
}
