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
 * Group gallery image records by note, preserving insertion order.
 * @param {Array} items
 * @returns {Array<object>}
 */
function groupItemsByNote(items) {
    const map = new Map();
    for (const it of items) {
        const key = it.noteUuid || it.noteUrl || it.noteName || "Untitled Note";
        if (!map.has(key)) {
            const tagsArr = Array.isArray(it.tagsList) && it.tagsList.length
                ? it.tagsList
                : (it.tags ? String(it.tags).split(",").map((t) => t.trim()).filter(Boolean) : []);
            const noteName = it.noteName || "Untitled Note";
            const noteUrl = it.noteUrl || "";
            map.set(key, {
                noteName,
                noteUuid: it.noteUuid || "",
                noteUrl,
                noteLink: noteUrl ? `[${noteName}](${noteUrl})` : noteName,
                tags: tagsArr,
                tagsText: tagsArr.length ? tagsArr.join(", ") : "",
                created: it.created || "",
                updated: it.updated || "",
                images: [],
            });
        }
        map.get(key).images.push(it);
    }
    return Array.from(map.values());
}

/**
 * Handler for appOption["Download!"].
 * Reuses scanNotesImages() and exports in self-contained HTML, Markdown, JSON, or CSV-safe RAW format.
 * @param {object} app
 * @returns {Promise<void>}
 */
export async function downloadGallery(app) {
    const result = await promptUser(
        app,
        "Select Details on which you want to Download Images (Note: Leave both Tag fields empty to include all notes. This will not create any new Images in Amplenote Domain — just uses the URL)",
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
    if (!dwFormat) {
        await showAlert(app, "Note: 'Format' must be provided.");
        return;
    }

    const { items, noteCount, failedCount } = await scanNotesImages(app, { tagNamesOr, tagNamesAnd, allImages });
    const grouped = groupItemsByNote(items);
    const timestamp = getCurrentDateTime();
    const { YYYYMMDD, HHMMSS } = timestamp;

    if (dwFormat === "json") {
        const jsonEntries = grouped.map((g) => ({
            noteName: g.noteName,
            noteUuid: g.noteUuid,
            noteUrl: g.noteUrl,
            noteLink: g.noteLink,
            tags: g.tags,
            tagsText: g.tagsText || "Untagged",
            created: g.created,
            updated: g.updated,
            imageCount: g.images.length,
            images: g.images.map((it) => ({
                source: it.isAmplenote ? "Amplenote" : "External",
                imageUrl: it.src,
                imageName: it.imageName || "",
                caption: it.caption || "",
            })),
        }));
        downloadTextFile(
            JSON.stringify(jsonEntries, null, 2),
            "Gallery_JSON.json",
            timestamp,
            "application/json;charset=utf-8"
        );
    } else if (dwFormat === "raw") {
        const header = "noteName,noteTags,imageIndex,source,noteLink,noteUrl,noteUuid,created,updated,imageUrl,imageName,caption\n";
        const rows = [];
        for (const g of grouped) {
            g.images.forEach((it, idx) => {
                rows.push(
                    [
                        g.noteName,
                        g.tagsText || "Untagged",
                        idx + 1,
                        it.isAmplenote ? "Amplenote" : "External",
                        g.noteLink,
                        g.noteUrl,
                        g.noteUuid,
                        g.created,
                        g.updated,
                        it.src,
                        it.imageName || "",
                        it.caption || "",
                    ]
                        .map((v) => `"${sanitizeCSVCell(v)}"`)
                        .join(",") + "\n"
                );
            });
        }
        downloadTextFile(header + rows.join(""), "Gallery_Raw_Template.csv", timestamp, "text/csv;charset=utf-8");
    } else if (dwFormat === "markdown") {
        const sections = grouped.map((g) => {
            const heading = `## ${g.noteLink}`;
            const meta = `> **Tags:** ${g.tagsText || "Untagged"} | **Images:** ${g.images.length}`;
            const imgs = g.images
                .map((it) => {
                    const line = `![${it.imageName || g.noteName}](${it.src})`;
                    return it.caption ? `${line}\n> ${it.caption}` : line;
                })
                .join("\n\n");
            return `${heading}\n\n${meta}\n\n${imgs}`;
        });
        const md = sections.length ? `${sections.join("\n\n---\n\n")}\n` : "";
        downloadTextFile(md, "Gallery_Markdown_Data.md", timestamp, "text/markdown;charset=utf-8");
    } else if (dwFormat === "html") {
        const htmlTemplate = buildGalleryHtml(items, {
            view: "standalone",
            refreshedAt: new Date().toISOString(),
            isEmbed: false,
            title: `Gallery Export ${YYYYMMDD}_${HHMMSS}`,
        });
        downloadTextFile(htmlTemplate, "Gallery_HTML.html", timestamp, "text/html;charset=utf-8");
    }

    const escAudit = (t) => String(t || "").replace(/([\\[\]()])/g, "\\$1").replace(/\n/g, " ");
    const auditReport = `
- **Gallery Option:** Download!, **Inputs:** [Tags(OR): ${escAudit(tagNamesOr)}; Tags(AND): ${escAudit(tagNamesAnd)}; All-Images: ${allImages}; Format: ${dwFormat};], **Summary:** ${items.length} images (${noteCount || 0} notes${failedCount ? `, ${failedCount} unreadable` : ""}), **Filename:** Starts with At => **At:** ${YYYYMMDD}_${HHMMSS}.

`;
    const auditnoteUUID = await appendAuditReport(app, auditReport);
    await navigateToNote(app, auditnoteUUID);
}
