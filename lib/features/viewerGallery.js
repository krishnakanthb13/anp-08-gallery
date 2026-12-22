import {
    SETTINGS_KEYS,
    REPORT_TAG,
    VIEWER_NOTE_NAME,
    AUDIT_NOTE_NAME,
    ALL_NOTES_PLACEHOLDER_UUID,
} from "../constants.js";
import {
    promptUser,
    showAlert,
    getOrCreateNoteBySetting,
    setSetting,
    insertNoteContent,
    replaceNoteContent,
    navigateToNote,
    getPluginUuid,
} from "../api.js";
import { getCurrentDateTime } from "../utils/index.js";

/**
 * Handler for appOption["Viewer!"].
 * Sets up the embedded gallery viewer note for either all notes or a single note.
 * @param {object} app
 */
export async function viewerGallery(app) {
    const result = await promptUser(
        app,
        "Select one option, (If you are selecting Single Note, select the specific note with images.)",
        {
            inputs: [
                {
                    label: "Select any one of the Collection Option",
                    type: "radio",
                    options: [
                        { label: "All the Notes", value: 1 },
                        { label: "Single Note", value: 2 }
                    ]
                },
                { label: "Select the Note", type: "note" }
            ]
        }
    );

    if (!result) {
        return;
    }

    const [noteOrAll, noteDetails] = result;
    if (!noteOrAll || (noteOrAll === 2 && !noteDetails)) {
        showAlert(app, "Note: 'Collection Option' is mandatory, and if 'Collection Option' is 'Single Note', 'Note' must also be provided.");
        return;
    }

    const { YYMMDD, HHMMSS } = getCurrentDateTime();

    const noteUUID = await getOrCreateNoteBySetting(
        app,
        SETTINGS_KEYS.VIEWER_UUID,
        VIEWER_NOTE_NAME,
        REPORT_TAG
    );

    const auditnoteUUID = await getOrCreateNoteBySetting(
        app,
        SETTINGS_KEYS.AUDIT_UUID,
        AUDIT_NOTE_NAME,
        REPORT_TAG
    );

    const pluginUUID = getPluginUuid(app);

    if (noteOrAll === 1) {
        await setSetting(app, SETTINGS_KEYS.VIEWER_ALL_IMGS, `${noteOrAll},${ALL_NOTES_PLACEHOLDER_UUID}`);

        const auditReport = `
- **Gallery Option:** Viewer!, **Inputs:** All Notes Images:, **Note:** [${VIEWER_NOTE_NAME}](https://www.amplenote.com/notes/${noteUUID}), **At:** ${YYMMDD}_${HHMMSS}.
	`;
        await insertNoteContent(app, auditnoteUUID, auditReport);
        await replaceNoteContent(app, noteUUID, `<object data="plugin://${pluginUUID}" data-aspect-ratio="1" />`);
        await navigateToNote(app, noteUUID);
    }

    if (noteOrAll === 2) {
        await setSetting(app, SETTINGS_KEYS.VIEWER_ALL_IMGS, `${noteOrAll},${noteDetails.uuid}`);

        const auditReport = `
- **Gallery Option:** Viewer!, **Inputs:** Single Note Images:, **Note:** [${noteDetails.name}](https://www.amplenote.com/notes/${noteDetails.uuid}), **At:** ${YYMMDD}_${HHMMSS}.
	`;
        await insertNoteContent(app, auditnoteUUID, auditReport);
        await insertNoteContent(app, noteDetails.uuid, `<object data="plugin://${pluginUUID}" data-aspect-ratio="1" />`);
        await navigateToNote(app, noteDetails.uuid);
    }
}
