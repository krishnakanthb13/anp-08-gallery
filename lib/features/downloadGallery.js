import {
    IMAGE_ID_REGEX,
    DEFAULT_CAPTION,
} from "../constants.js";
import {
    promptUser,
    showAlert,
    filterNotesByTags,
    getNoteContent,
    appendAuditReport,
    navigateToNote,
} from "../api.js";
import {
    formatDateTime,
    getCurrentDateTime,
    extractImagesFromContent,
    removeDuplicates,
    downloadTextFile,
} from "../utils/index.js";
import { buildGalleryHtml } from "../htmlBuilder.js";

/**
 * Handler for appOption["Download!"].
 * Exports image metadata/links in HTML, Markdown, JSON, or RAW format.
 * @param {object} app
 * @returns {Promise<void>}
 */
export async function downloadGallery(app) {
    const result = await promptUser(
        app,
        "Select Details on which you want to Download Images (Note: This will not be creating any new Images in Amplenote Domain!, Just uses the URL)",
        {
            inputs: [
                {
                    label: "Select Tags [OR] (Each tag is searched separately)",
                    type: "tags",
                    limit: 10,
                    placeholder: "Enter tag/'s' (Max 10)"
                },
                {
                    label: "Select Tags [AND] (Combined tag is searched)",
                    type: "tags",
                    limit: 10,
                    placeholder: "Enter tag/'s' (Max 10)"
                },
                {
                    label: "Include Non-Amplenote Images (Default: Only Amplenote Images)",
                    type: "checkbox"
                },
                {
                    label: "Select the format that you want to download in!",
                    type: "radio",
                    options: [
                        { label: "HTML Gallery Download (Recommended)", value: "html" },
                        { label: "Markdown Image Links", value: "markdown" },
                        { label: "Image Properties JSON", value: "json" },
                        { label: "Image Properties RAW File", value: "raw" }
                    ]
                }
            ]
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

    const notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);

    const resultsArray = [];
    const resultsArray2 = [];
    const rawLines = [];
    const markdownLines = [];

    for (const note of notes) {
        try {
            const noteContent = await getNoteContent(app, note.uuid);
            const images = extractImagesFromContent(noteContent, allImages, DEFAULT_CAPTION);

            if (images.length > 0) {
                const tagsJoined = note.tags.join(',');
                const noteUrl = `https://www.amplenote.com/notes/${note.uuid}`;
                const noteLink = `[${note.name}](${noteUrl})`;
                const createdStr = formatDateTime(note.created);
                const updatedStr = formatDateTime(note.updated);

                for (const image of images) {
                    const idMatch = image.url.match(IMAGE_ID_REGEX);
                    const imageIdentifier = idMatch ? idMatch[1] : '';

                    const resultEntry = {
                        notetags: tagsJoined,
                        notelink: noteLink,
                        noteurl: noteUrl,
                        notename: note.name,
                        noteuuid: note.uuid,
                        notecreated: createdStr,
                        noteupdated: updatedStr,
                        imageurl: image.url,
                        imagename: imageIdentifier,
                        caption: image.caption
                    };

                    resultsArray.push(resultEntry);

                    if (dwFormat === "raw") {
                        rawLines.push(
                            `${resultEntry.notetags},${resultEntry.notelink},${resultEntry.noteurl},${resultEntry.notename},${resultEntry.noteuuid},${resultEntry.notecreated},${resultEntry.noteupdated},${resultEntry.imageurl},${resultEntry.imagename},${resultEntry.caption}\n`
                        );
                    } else if (dwFormat === "markdown") {
                        markdownLines.push(`'![${resultEntry.imagename}](${resultEntry.imageurl})',\n`);
                    } else if (dwFormat === "html") {
                        resultsArray2.push({
                            href: image.url,
                            src: image.url,
                            caption: `${image.caption}<br>Notename: ${note.name}, Tags: (${tagsJoined}), UUID: ${note.uuid}`,
                            alt: note.name,
                            tags: tagsJoined
                        });
                    }
                }
            }
        } catch (err) {
            console.error("Error while processing note:", note, err);
            continue;
        }
    }

    const timestamp = getCurrentDateTime();
    const { YYMMDD, HHMMSS } = timestamp;

    if (dwFormat === "json") {
        const deduplicatedArray = removeDuplicates(resultsArray);
        const jsonTemplate = JSON.stringify(deduplicatedArray, null, 2);
        downloadTextFile(jsonTemplate, "Gallery_JSON.json", timestamp);
    } else if (dwFormat === "raw") {
        downloadTextFile(rawLines.join(""), "Gallery_Raw_Template.txt", timestamp);
    } else if (dwFormat === "markdown") {
        downloadTextFile(markdownLines.join(""), "Gallery_Markdown_Data.txt", timestamp);
    } else if (dwFormat === "html") {
        const deduplicatedArray2 = removeDuplicates(resultsArray2);
        const jsonTemplate2 = JSON.stringify(deduplicatedArray2, null, 2);
        const htmlTemplate = buildGalleryHtml(jsonTemplate2);
        downloadTextFile(htmlTemplate, "Gallery_HTML.html", timestamp);
    }

    const auditReport = `
- **Gallery Option:** Download!, **Inputs:** [Tags(OR): ${tagNamesOr}; Tags(AND): ${tagNamesAnd}; All-Images: ${allImages}; Format: ${dwFormat};], **Filename:** Starts with At => **At:** ${YYMMDD}_${HHMMSS}.

`;
    const auditnoteUUID = await appendAuditReport(app, auditReport);
    await navigateToNote(app, auditnoteUUID);
}
