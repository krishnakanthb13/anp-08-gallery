import {
    SETTINGS_KEYS,
    AUDIT_NOTE_NAME,
    REPORT_TAG,
    DEFAULT_CAPTION,
    IMAGE_ID_REGEX,
    SCAN_BATCH_SIZE,
} from "./constants.js";
import {
    extractImagesFromContent,
    formatDateTime,
    isAmplenoteImage,
    removeDuplicates,
} from "./utils/index.js";

/**
 * Yield execution briefly to the host event loop between scan batches.
 * @returns {Promise<void>}
 */
function yieldToEventLoop() {
    return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Update Amplenote's running-plugin status indicator when supported.
 * @param {object} app
 * @param {string} message
 */
export function setPluginStatus(app, message) {
    if (typeof app?.context?.statusMessage === "function") {
        app.context.statusMessage(message);
    } else if (typeof app?.status === "function") {
        app.status(message);
    }
}

/**
 * Prompt the user with Amplenote's modal dialog.
 * @param {object} app
 * @param {string} message
 * @param {object} options
 * @returns {Promise<Array|null>}
 */
export async function promptUser(app, message, options) {
    try {
        return await app.prompt(message, options);
    } catch (err) {
        console.error("[Gallery API] promptUser failed:", err);
        throw err;
    }
}

/**
 * Display an alert dialog to the user.
 * @param {object} app
 * @param {string} message
 * @returns {Promise<void>}
 */
export async function showAlert(app, message) {
    try {
        return await app.alert(message);
    } catch (err) {
        console.error("[Gallery API] showAlert failed:", err);
        throw err;
    }
}

/**
 * Fetch the markdown content of a note by UUID.
 * @param {object} app
 * @param {string} uuid
 * @returns {Promise<string>}
 */
export async function getNoteContent(app, uuid) {
    if (!uuid || typeof uuid !== "string") {
        throw new Error("[Gallery API] getNoteContent requires a valid note UUID.");
    }
    try {
        return await app.getNoteContent({ uuid });
    } catch (err) {
        console.error(`[Gallery API] getNoteContent failed for UUID ${uuid}:`, err);
        throw err;
    }
}

/**
 * Create a new note with the given name and tags.
 * @param {object} app
 * @param {string} name
 * @param {string[]} tags
 * @returns {Promise<string>}
 */
export async function createNote(app, name, tags) {
    try {
        return await app.createNote(name, tags);
    } catch (err) {
        console.error(`[Gallery API] createNote failed for "${name}":`, err);
        throw err;
    }
}

/**
 * Replace the entire content of a note by UUID.
 * @param {object} app
 * @param {string} uuid
 * @param {string} content
 * @returns {Promise<void>}
 */
export async function replaceNoteContent(app, uuid, content) {
    if (!uuid || typeof uuid !== "string") {
        throw new Error("[Gallery API] replaceNoteContent requires a valid note UUID.");
    }
    try {
        return await app.replaceNoteContent({ uuid }, content);
    } catch (err) {
        console.error(`[Gallery API] replaceNoteContent failed for UUID ${uuid}:`, err);
        throw err;
    }
}

/**
 * Insert content into a note by UUID.
 * @param {object} app
 * @param {string} uuid
 * @param {string} content
 * @returns {Promise<void>}
 */
export async function insertNoteContent(app, uuid, content) {
    if (!uuid || typeof uuid !== "string") {
        throw new Error("[Gallery API] insertNoteContent requires a valid note UUID.");
    }
    try {
        return await app.insertNoteContent({ uuid }, content);
    } catch (err) {
        console.error(`[Gallery API] insertNoteContent failed for UUID ${uuid}:`, err);
        throw err;
    }
}

/**
 * Look up a single note handle by UUID.
 * @param {object} app
 * @param {string} uuid
 * @returns {Promise<object|null>}
 */
export async function findNoteByUuid(app, uuid) {
    if (!uuid || typeof uuid !== "string") {
        return null;
    }
    try {
        return await app.findNote({ uuid });
    } catch (err) {
        console.error(`[Gallery API] findNoteByUuid failed for UUID ${uuid}:`, err);
        return null;
    }
}

/**
 * Retrieve all notes in the `^vault` group.
 * @param {object} app
 * @returns {Promise<Array>}
 */
export async function filterVaultNotes(app) {
    try {
        return await app.filterNotes({ group: "^vault" });
    } catch (err) {
        console.error("[Gallery API] filterVaultNotes failed:", err);
        throw err;
    }
}

/**
 * Read a plugin setting value by key.
 * @param {object} app
 * @param {string} key
 * @returns {any}
 */
export function getSetting(app, key) {
    return app?.settings?.[key];
}

/**
 * Persist a plugin setting value by key when supported by the host runtime.
 * @param {object} app
 * @param {string} key
 * @param {any} value
 * @returns {Promise<void>}
 */
export async function setSetting(app, key, value) {
    if (typeof app?.setSetting !== "function") {
        console.warn(`[Gallery API] app.setSetting is unavailable; skipping write for "${key}".`);
        return;
    }
    try {
        return await app.setSetting(key, value);
    } catch (err) {
        console.error(`[Gallery API] setSetting failed for key "${key}":`, err);
        throw err;
    }
}

/**
 * Navigate the Amplenote client to a note URL by UUID.
 * @param {object} app
 * @param {string} uuid
 * @returns {Promise<void>}
 */
export async function navigateToNote(app, uuid) {
    if (!uuid || typeof uuid !== "string") {
        throw new Error("[Gallery API] navigateToNote requires a valid note UUID.");
    }
    try {
        return await app.navigate(`https://www.amplenote.com/notes/${uuid}`);
    } catch (err) {
        console.error(`[Gallery API] navigateToNote failed for UUID ${uuid}:`, err);
        throw err;
    }
}

/**
 * Retrieve the current plugin's UUID from app context.
 * @param {object} app
 * @returns {string|undefined}
 */
export function getPluginUuid(app) {
    return app?.context?.pluginUUID;
}

/**
 * Filter notes by OR tags and/or AND tags, deduplicating the resulting list.
 * @param {object} app
 * @param {string} tagNamesOr
 * @param {string} tagNamesAnd
 * @returns {Promise<Array>}
 */
export async function filterNotesByTags(app, tagNamesOr, tagNamesAnd) {
    const tagsArray = tagNamesOr ? tagNamesOr.split(",").map((tag) => tag.trim()).filter(Boolean) : [];
    const filteredNotes = [];

    try {
        if (tagsArray.length > 0 || tagNamesAnd) {
            for (const tag of tagsArray) {
                const notesByTag = await app.filterNotes({ tag });
                filteredNotes.push(...notesByTag);
            }
            if (tagNamesAnd) {
                const notesByGroup = await app.filterNotes({ tag: tagNamesAnd });
                filteredNotes.push(...notesByGroup);
            }
        } else {
            const notesByGroup = await app.filterNotes({ group: "^vault" });
            filteredNotes.push(...notesByGroup);
        }
    } catch (err) {
        console.error("[Gallery API] filterNotesByTags failed:", err);
        throw err;
    }

    return [...new Set(filteredNotes)];
}

/**
 * Retrieve a note UUID stored in plugin settings, or create the note and store it.
 * @param {object} app
 * @param {string} settingKey
 * @param {string} noteName
 * @param {string[]} tags
 * @returns {Promise<string>}
 */
export async function getOrCreateNoteBySetting(app, settingKey, noteName, tags) {
    const existingUUID = await getSetting(app, settingKey);
    if (existingUUID) {
        return existingUUID;
    }
    const newUUID = await createNote(app, noteName, tags);
    await setSetting(app, settingKey, newUUID);
    return newUUID;
}

/**
 * Ensure the audit note exists and append a formatted audit report entry to it.
 * @param {object} app
 * @param {string} reportContent
 * @returns {Promise<string>} audit note UUID
 */
export async function appendAuditReport(app, reportContent) {
    const auditnoteUUID = await getOrCreateNoteBySetting(
        app,
        SETTINGS_KEYS.AUDIT_UUID,
        AUDIT_NOTE_NAME,
        REPORT_TAG
    );
    await insertNoteContent(app, auditnoteUUID, reportContent);
    return auditnoteUUID;
}

/**
 * Open the interactive Gallery in Amplenote's Full Screen embed viewer.
 * @param {object} app
 * @param {object} [initialArgs={}]
 * @returns {Promise<void>}
 */
export async function openFullScreenViewer(app, initialArgs = {}) {
    if (typeof app?.openEmbed !== "function") {
        throw new Error("Full-screen embed API (app.openEmbed) is unavailable.");
    }
    await app.openEmbed({ view: "fullscreen", ...initialArgs });
    const pluginUUID = getPluginUuid(app);
    if (pluginUUID && typeof app.navigate === "function") {
        try {
            await app.navigate(`https://www.amplenote.com/notes/plugins/${pluginUUID}`);
        } catch (err) {
            console.warn("[Gallery API] Optional navigate after openEmbed failed:", err);
        }
    }
}

/**
 * Scan notes cooperatively in batches and return deduplicated gallery item records.
 * @param {object} app
 * @param {object} [options={}]
 * @param {string} [options.noteUuid] - Scan only this single note when set.
 * @param {string} [options.tagNamesOr]
 * @param {string} [options.tagNamesAnd]
 * @param {boolean} [options.allImages=true]
 * @returns {Promise<{ items: Array, noteCount: number, failedCount: number }>}
 */
export async function scanNotesImages(app, options = {}) {
    const { noteUuid = "", tagNamesOr = "", tagNamesAnd = "", allImages = true } = options;

    let notes = [];
    if (noteUuid) {
        const single = await findNoteByUuid(app, noteUuid);
        notes = single ? [single] : [];
    } else if (tagNamesOr || tagNamesAnd) {
        notes = await filterNotesByTags(app, tagNamesOr, tagNamesAnd);
    } else {
        notes = await filterVaultNotes(app);
    }

    const items = [];
    let failedCount = 0;

    for (let i = 0; i < notes.length; i++) {
        const note = notes[i];
        try {
            const noteContent = await getNoteContent(app, note.uuid);
            const images = extractImagesFromContent(noteContent, allImages, DEFAULT_CAPTION);
            if (images.length > 0) {
                const tagsList = Array.isArray(note.tags) ? note.tags : [];
                const tagsJoined = tagsList.join(",");
                const noteUrl = `https://www.amplenote.com/notes/${note.uuid}`;
                const createdStr = note.created ? formatDateTime(note.created) : "";
                const updatedStr = note.updated ? formatDateTime(note.updated) : "";

                for (const image of images) {
                    const idMatch = image.url.match(IMAGE_ID_REGEX);
                    const imageName = idMatch ? idMatch[1] : "";
                    const isAmple = isAmplenoteImage(image.url);
                    items.push({
                        href: image.url,
                        src: image.url,
                        caption: image.caption,
                        alt: note.name || "Untitled Note",
                        noteName: note.name || "Untitled Note",
                        noteUuid: note.uuid,
                        noteUrl,
                        tags: tagsJoined,
                        tagsList,
                        created: createdStr,
                        updated: updatedStr,
                        imageName,
                        isAmplenote: isAmple,
                    });
                }
            }
        } catch (err) {
            failedCount += 1;
            console.error("[Gallery API] Error scanning note:", note?.uuid, err);
        }

        if ((i + 1) % SCAN_BATCH_SIZE === 0) {
            await yieldToEventLoop();
        }
    }

    return {
        items: removeDuplicates(items),
        noteCount: notes.length,
        failedCount,
    };
}
