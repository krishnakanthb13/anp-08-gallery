// Setting keys persisted in Amplenote plugin settings (consolidated from 3 → 1)
export const SETTINGS_KEYS = {
    AUDIT_UUID: "Gallery_Image_Audit_UUID [Do not Edit!]",
};

// Note titles and report tags
export const REPORT_TAG = ["-reports/-image-gallery"];
export const AUDIT_NOTE_NAME = "Image Gallery Audit";
export const AMPLENOTE_IMAGE_HOST = "images.amplenote.com";

// Defaults
export const IMAGE_RESOLUTION = "300";
export const DEFAULT_CAPTION = "";
export const DOWNLOAD_REVOKE_DELAY_MS = 1500;
export const SCAN_BATCH_SIZE = 10;

// Embed configuration for Peek Viewer & Full Screen Viewer
export const EMBED_CONFIG = {
    id: "anp-08-gallery-embed",
    aspectRatio: 1.5,
};

// Browser localStorage cache keys
export const CACHE_KEYS = {
    GALLERY_DATA: "ANP_Gallery_Cache_v1",
    THEME: "ANP_Gallery_Theme_v1",
    HIDDEN_IMAGES: "ANP_Gallery_Hidden_v1",
    FAVORITE_IMAGES: "ANP_Gallery_Favorites_v1",
};

// 8 curated themes (4 light + 4 dark) per common-issues-and-fixes/cycling-themes.md
export const THEMES = [
    { id: "light", name: "Clean Daylight", icon: "☀️", type: "light" },
    { id: "sepia", name: "Sepia Parchment", icon: "📜", type: "light" },
    { id: "matcha", name: "Matcha Latte", icon: "🍵", type: "light" },
    { id: "nord-light", name: "Nord Frost", icon: "🧊", type: "light" },
    { id: "midnight", name: "Midnight Slate", icon: "🌌", type: "dark" },
    { id: "nord", name: "Nord Arctic", icon: "❄️", type: "dark" },
    { id: "dracula", name: "Dracula Neo", icon: "🧛", type: "dark" },
    { id: "emerald", name: "Emerald Forest", icon: "🌲", type: "dark" },
];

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
    "| Note | Source | Tags | Created | Updated | Images |\n" +
    "|------|--------|------|---------|---------|--------|\n";
