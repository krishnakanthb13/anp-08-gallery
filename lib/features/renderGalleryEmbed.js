import {
    SETTINGS_KEYS,
    DEFAULT_CAPTION,
} from "../constants.js";
import {
    getSetting,
    findNoteByUuid,
    filterVaultNotes,
    getNoteContent,
} from "../api.js";
import {
    extractImagesFromContent,
    removeDuplicates,
} from "../utils/index.js";
import { buildGalleryHtml } from "../htmlBuilder.js";

/**
 * Handler for renderEmbed.
 * Renders the interactive UIkit HTML gallery for either a single note or all vault notes.
 * @param {object} app
 * @param {...any} args
 * @returns {Promise<string>}
 */
export async function renderGalleryEmbed(app, ...args) {
    const storedValue = getSetting(app, SETTINGS_KEYS.VIEWER_ALL_IMGS);
    const singleNoteuuid = typeof storedValue === "string" ? storedValue.split(',')[1]?.trim() : "";

    const notesByGroup2 = await findNoteByUuid(app, singleNoteuuid);
    const notes = notesByGroup2 ? [notesByGroup2] : await filterVaultNotes(app);

    const resultsArray2 = [];

    for (const note of notes) {
        try {
            const noteContent = await getNoteContent(app, note.uuid);
            const allImages = true;
            const images = extractImagesFromContent(noteContent, allImages, DEFAULT_CAPTION);

            if (images.length > 0) {
                for (const image of images) {
                    resultsArray2.push({
                        href: image.url,
                        src: image.url,
                        caption: `${image.caption}<br>Notename: ${note.name}, Tags: (${note.tags.join(',')}), UUID: ${note.uuid}`,
                        alt: note.name,
                        tags: `${note.tags.join(',')}`
                    });
                }
            }
        } catch (err) {
            console.error("Error while processing note:", note, err);
            continue;
        }
    }

    const deduplicatedArray2 = removeDuplicates(resultsArray2);
    const jsonTemplate2 = JSON.stringify(deduplicatedArray2, null, 2);

    return buildGalleryHtml(jsonTemplate2);
}
