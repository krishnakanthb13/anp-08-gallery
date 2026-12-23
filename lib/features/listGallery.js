import {
    REPORT_TAG,
    HORIZONTAL_LINE,
    GALLERY_INTRO,
    TABLE_HEADER,
} from "../constants.js";
import {
    promptUser,
    showAlert,
    filterNotesByTags,
    getNoteContent,
    createNote,
    replaceNoteContent,
    appendAuditReport,
    navigateToNote,
    openFullScreenViewer,
} from "../api.js";
import {
    formatDateTime,
    getCurrentDateTime,
    extractImagesFromContent,
    extractHeaderImages,
    formatImageLinks,
    isAmplenoteImage,
} from "../utils/index.js";

/**
 * Compute source label summary for a list of images.
 * @param {Array<{ url: string }>} images
 * @returns {string}
 */
function summarizeSources(images) {
    const anCount = images.filter((img) => isAmplenoteImage(img.url)).length;
    const extCount = images.length - anCount;
    if (anCount > 0 && extCount > 0) return `AN (${anCount}), EXT (${extCount})`;
    return anCount > 0 ? "AN" : "EXT";
}

/**
 * Format a single table row or document section entry for List! output.
 * @param {object} params
 * @returns {string}
 */
function formatTagsList(tags) {
    if (Array.isArray(tags)) return tags.length ? tags.join(", ") : "—";
    const s = String(tags || "").trim();
    return s || "—";
}

function escapeTableText(text) {
    return String(text || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function escapeAuditText(text) {
    return String(text || "").replace(/([\\[\]()])/g, "\\$1").replace(/\n/g, " ");
}

function escapeLinkText(text) {
    return String(text || "").replace(/([\\[\]])/g, "\\$1").replace(/\n/g, " ");
}

function headerAnchorSlug(headerText) {
    return String(headerText || "").trim().replace(/\s+/g, "_");
}

function formatSectionEntry({ headingPrefix, link, sourceLabel, tags, createdStr, updatedStr, imageLinks, mdTable }) {
    const safeTags = formatTagsList(tags);
    if (mdTable) {
        return `| ${link} | ${sourceLabel} | ${escapeTableText(safeTags)} | ${createdStr} | ${updatedStr} | ${imageLinks} |\n`;
    }
    return `
### ${headingPrefix}: ${link}
> Source: ${sourceLabel} | Tags: ${safeTags}
> Created: ${createdStr} | Updated: ${updatedStr}

${imageLinks}

${HORIZONTAL_LINE}`;
}

/**
 * Handler for appOption["List!"].
 * Generates a summary-enriched Markdown gallery note and optionally opens the filtered set in Full Screen Viewer.
 * @param {object} app
 * @returns {Promise<void>}
 */
export async function listGallery(app) {
    const result = await promptUser(
        app,
        "Select Details on which you want to list Images (Note: This will not create any new Images in Amplenote Domain — just uses the URL)",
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
                    label: "Get the details in a Table Format! (Default: Document Format!)",
                    type: "checkbox",
                },
                {
                    label: "Get finer filtering, by Header Segregation! (Default: Note Segregation!)",
                    type: "checkbox",
                },
                {
                    label: "Also open filtered results in Full Screen Gallery Viewer",
                    type: "checkbox",
                },
            ],
        }
    );

    if (!result) {
        return;
    }

    const [tagNamesOr, tagNamesAnd, allImages, mdTable, headerSeg, openViewer] = result;
    if (!tagNamesOr && !tagNamesAnd) {
        await showAlert(app, "Note: At least one of Optional Items (Tag OR, Tag AND) must be selected");
        return;
    }

    const notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);
    const sections = [];
    let totalImages = 0;
    let amplenoteCount = 0;
    let externalCount = 0;
    let matchedNotes = 0;
    let failedNotes = 0;
    const tagSet = new Set();

    const recordStats = (note, images) => {
        if (!images.length) return;
        totalImages += images.length;
        for (const img of images) {
            if (isAmplenoteImage(img.url)) amplenoteCount += 1;
            else externalCount += 1;
        }
        for (const t of note.tags || []) tagSet.add(t);
    };

    for (const note of notes) {
        try {
            const noteContent = await getNoteContent(app, note.uuid);
            const createdStr = formatDateTime(note.created);
            const updatedStr = formatDateTime(note.updated);

            if (headerSeg) {
                const { headers, headerImages } = extractHeaderImages(noteContent, allImages);
                const headersToProcess = headers.length ? headers : [{ text: "defaultHeader" }];
                let noteHasImages = false;

                for (const header of headersToProcess) {
                    const imagesUnderHeader = headerImages[header.text] || [];
                    if (imagesUnderHeader.length === 0) continue;

                    noteHasImages = true;
                    recordStats(note, imagesUnderHeader);
                    const safeNoteName = mdTable ? escapeTableText(escapeLinkText(note.name)) : escapeLinkText(note.name);
                    const headerText = header.text === "defaultHeader" ? note.name : header.text;
                    const safeHeaderText = mdTable ? escapeTableText(escapeLinkText(headerText)) : escapeLinkText(headerText);
                    const link = header.text === "defaultHeader"
                        ? `[${safeNoteName}](https://www.amplenote.com/notes/${note.uuid})`
                        : `[${safeNoteName}#${safeHeaderText}](https://www.amplenote.com/notes/${note.uuid}#${encodeURIComponent(headerAnchorSlug(headerText))})`;

                    sections.push(formatSectionEntry({
                        headingPrefix: "Header",
                        link,
                        sourceLabel: summarizeSources(imagesUnderHeader),
                        tags: note.tags,
                        createdStr,
                        updatedStr,
                        imageLinks: formatImageLinks(imagesUnderHeader, mdTable),
                        mdTable,
                    }));
                }
                if (noteHasImages) matchedNotes += 1;
            } else {
                const images = extractImagesFromContent(noteContent, allImages, "");
                if (images.length === 0) continue;

                matchedNotes += 1;
                recordStats(note, images);
                const safeNoteName = mdTable ? escapeTableText(escapeLinkText(note.name)) : escapeLinkText(note.name);
                sections.push(formatSectionEntry({
                    headingPrefix: "Note",
                    link: `[${safeNoteName}](https://www.amplenote.com/notes/${note.uuid})`,
                    sourceLabel: summarizeSources(images),
                    tags: note.tags,
                    createdStr,
                    updatedStr,
                    imageLinks: formatImageLinks(images, mdTable),
                    mdTable,
                }));
            }
        } catch (err) {
            failedNotes += 1;
            console.error(`Error processing note: ${note.name}`, err);
        }
    }

    const summaryBlock = `> **Summary:** ${totalImages} image(s) across ${matchedNotes} note(s) — **AN:** ${amplenoteCount} | **EXT:** ${externalCount} | **Unique Tags:** ${tagSet.size}${failedNotes ? ` | **Unreadable Notes:** ${failedNotes}` : ""}\n${HORIZONTAL_LINE}`;
    const bodyPrefix = mdTable ? `${GALLERY_INTRO}${summaryBlock}${TABLE_HEADER}` : `${GALLERY_INTRO}${summaryBlock}`;
    if (mdTable) {
        sections.push(`\n${HORIZONTAL_LINE}`);
    }
    const finalResults = bodyPrefix + sections.join("");

    const { YYYYMMDD, HHMMSS } = getCurrentDateTime();
    const newNoteName = `Image Gallery List ${YYYYMMDD}_${HHMMSS}`;
    const noteUUID = await createNote(app, newNoteName, REPORT_TAG);
    await replaceNoteContent(app, noteUUID, finalResults);

    const auditReport = `
- **Gallery Option:** List!, **Inputs:** [Tags(OR): ${escapeAuditText(tagNamesOr)}; Tags(AND): ${escapeAuditText(tagNamesAnd)}; All-Images: ${allImages}; Table: ${mdTable}; HeaderSeg: ${headerSeg}; OpenViewer: ${Boolean(openViewer)}], **Summary:** ${totalImages} images (${matchedNotes} notes${failedNotes ? `, ${failedNotes} unreadable` : ""}), **Note:** [${escapeLinkText(newNoteName)}](https://www.amplenote.com/notes/${noteUUID}), **At:** ${YYYYMMDD}_${HHMMSS}.

`;
    await appendAuditReport(app, auditReport);

    if (openViewer) {
        await openFullScreenViewer(app, { tagNamesOr, tagNamesAnd, allImages });
    } else {
        await navigateToNote(app, noteUUID);
    }
}
