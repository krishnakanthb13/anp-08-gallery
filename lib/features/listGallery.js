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
} from "../api.js";
import {
    formatDateTime,
    getCurrentDateTime,
    extractImagesFromContent,
    extractHeaderImages,
    formatImageLinks,
} from "../utils/index.js";

/**
 * Handler for appOption["List!"].
 * Extracts images from notes matching the selected tags and generates a gallery note.
 * @param {object} app
 * @returns {Promise<void>}
 */
export async function listGallery(app) {
    const result = await promptUser(
        app,
        "Select Details on which you want to list of Images (Note: This will not be creating any new Images in Amplenote Domain!, Just uses the URL)",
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
                    label: "Get the details in a Table Format! (Default: Document Format!)",
                    type: "checkbox"
                },
                {
                    label: "Get finer filtering, by Header Segregation! (Default: Note Segregation!)",
                    type: "checkbox"
                }
            ]
        }
    );

    if (!result) {
        return;
    }

    const [tagNamesOr, tagNamesAnd, allImages, mdTable, headerSeg] = result;
    if (!tagNamesOr && !tagNamesAnd) {
        showAlert(app, "Note: At least one of Optional Items (Tag OR, Tag AND) must be selected");
        return;
    }

    const notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);
    const sections = mdTable ? [`${GALLERY_INTRO}${TABLE_HEADER}`] : [`${GALLERY_INTRO}`];

    if (headerSeg) {
        for (const note of notes) {
            try {
                const noteContent = await getNoteContent(app, note.uuid);
                const { headers, headerImages } = extractHeaderImages(noteContent, allImages);
                const headersToProcess = headers.length ? headers : [{ text: "defaultHeader" }];
                const createdStr = formatDateTime(note.created);
                const updatedStr = formatDateTime(note.updated);

                for (const header of headersToProcess) {
                    const headerText = header.text === "defaultHeader" ? note.name : header.text;
                    const imagesUnderHeader = headerImages[header.text] || headerImages["defaultHeader"];

                    if (imagesUnderHeader.length > 0) {
                        const headerLink = header.text === "defaultHeader"
                            ? `[${note.name}](https://www.amplenote.com/notes/${note.uuid})`
                            : `[${note.name}#${headerText}](https://www.amplenote.com/notes/${note.uuid}#${encodeURIComponent(headerText)})`;

                        const imageLinks = formatImageLinks(imagesUnderHeader, mdTable);

                        if (mdTable) {
                            sections.push(`| ${headerLink} | ${note.tags} | ${createdStr} | ${updatedStr} | ${imageLinks} |\n`);
                        } else {
                            sections.push(`
### Header: ${headerLink}
> Tags: ${note.tags}
> Created: ${createdStr}
> Updated: ${updatedStr}

${imageLinks}

${HORIZONTAL_LINE}
						`);
                        }
                    }
                }
            } catch (err) {
                console.error(`Error processing note: ${note.name}`, err);
                continue;
            }
        }
    } else {
        for (const note of notes) {
            try {
                const noteContent = await getNoteContent(app, note.uuid);
                const images = extractImagesFromContent(noteContent, allImages, '');

                if (images.length > 0) {
                    const createdStr = formatDateTime(note.created);
                    const updatedStr = formatDateTime(note.updated);
                    const imageLinks = formatImageLinks(images, mdTable);

                    if (mdTable) {
                        sections.push(`| [${note.name}](https://www.amplenote.com/notes/${note.uuid}) | ${note.tags} | ${createdStr} | ${updatedStr} | ${imageLinks} |\n`);
                    } else {
                        sections.push(`
### Note: [${note.name}](https://www.amplenote.com/notes/${note.uuid})
> Tags: ${note.tags}
> Created: ${createdStr}
> Updated: ${updatedStr}

${imageLinks}

${HORIZONTAL_LINE}
                    `);
                    }
                }
            } catch (err) {
                console.error(`Error processing note: ${note.name}`, err);
                continue;
            }
        }
    }

    if (mdTable) {
        sections.push(`\n${HORIZONTAL_LINE}`);
    }
    const finalResults = sections.join("");

    const { YYMMDD, HHMMSS } = getCurrentDateTime();
    const newNoteName = `Image Gallery List ${YYMMDD}_${HHMMSS}`;
    const noteUUID = await createNote(app, newNoteName, REPORT_TAG);
    await replaceNoteContent(app, noteUUID, finalResults);

    const auditReport = `
- **Gallery Option:** List!, **Inputs:** [Tags(OR): ${tagNamesOr}; Tags(AND): ${tagNamesAnd}; All-Images: ${allImages}; Table: ${mdTable}; HeaderSeg: ${headerSeg}], **Note:** [${newNoteName}](https://www.amplenote.com/notes/${noteUUID}), **At:** ${YYMMDD}_${HHMMSS}.

`;
    await appendAuditReport(app, auditReport);
    await navigateToNote(app, noteUUID);
}
