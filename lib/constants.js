// Setting keys persisted in Amplenote plugin settings
export const SETTINGS_KEYS = {
    AUDIT_UUID: "Gallery_Image_Audit_UUID [Do not Edit!]",
    VIEWER_UUID: "Gallery_Image_Viewer_UUID [Do not Edit!]",
    VIEWER_ALL_IMGS: "Gallery_Image_Viewer_AllImgs [Do not Edit!]",
};

// Note titles and report tags
export const REPORT_TAG = ['-reports/-image-gallery'];
export const AUDIT_NOTE_NAME = "Image Gallery Audit";
export const VIEWER_NOTE_NAME = "Gallery: Image Viewer";
export const ALL_NOTES_PLACEHOLDER_UUID = "00000000-0000-0000-0000-000000000000";

// Defaults
export const IMAGE_RESOLUTION = "300";
export const DEFAULT_CAPTION = "No Caption Available or Unable to Fetch.";

// Regex patterns
export const IMAGE_ID_REGEX = /\/([^/]+)$/;

/**
 * Create a fresh global regex for matching H1–H3 markdown headers.
 * Returning a new RegExp avoids stale lastIndex state across calls.
 * @returns {RegExp}
 */
export const getHeaderPattern = () =>
    /^(#{1,3})\s+([^[\n]+)(?:\[[^\]]*\]\([^)]*\))?(?:\s*(.*))?$/gm;

/**
 * Create a fresh global regex for matching markdown images and optional captions.
 * @param {boolean} allImages - Include non-Amplenote image URLs when true.
 * @returns {RegExp}
 */
export const getImagePattern = (allImages) =>
    allImages
        ? /!\[.*?\]\((.*?)\)(?:\s*\[\^.*?\])?(?:\n>\s*(.*))?/g
        : /!\[.*?\]\((https:\/\/images\.amplenote\.com\/.*?)\)(?:\s*\[\^.*?\])?(?:\n>\s*(.*))?/g;

// Markdown formatting blocks
export const HORIZONTAL_LINE = `

---

`;

export const GALLERY_INTRO = `
# Welcome to your Gallery!
## Here you can find all your Photos in your Amplenote Notes.
### Whether you selected Documentation Format or Table Format, your complete list is displayed here.
${HORIZONTAL_LINE}
`;

export const TABLE_HEADER =
    "| Note | Tags | Created | Updated | Images |\n" +
    "|------|------|---------|---------|--------|\n";
