import { AMPLENOTE_IMAGE_HOST, DOWNLOAD_REVOKE_DELAY_MS } from "../constants.js";

/**
 * Remove duplicate gallery items, keyed on note UUID + image URL + caption
 * (field-order independent; falls back to full serialization for other shapes).
 * @param {Array} array
 * @returns {Array}
 */
export function removeDuplicates(array) {
    const seen = new Set();
    return array.filter((item) => {
        const key =
            item && typeof item === "object" && "src" in item && "noteUuid" in item
                ? `${item.noteUuid}|${item.src}|${item.caption || ""}`
                : JSON.stringify(item);
        if (seen.has(key)) {
            return false;
        }
        seen.add(key);
        return true;
    });
}

/**
 * Neutralize potential CSV formula injection attacks per RFC 4180 & OWASP guidelines.
 * @param {*} value
 * @returns {string}
 */
export function sanitizeCSVCell(value) {
    if (value === null || value === undefined) return "";
    let str = String(value).trim();
    if (/^[=+\-@\t\r]/.test(str)) {
        str = "'" + str;
    }
    return str.replace(/"/g, '""');
}

/**
 * Check whether an image URL is hosted on Amplenote's image domain.
 * @param {string} url
 * @returns {boolean}
 */
export function isAmplenoteImage(url) {
    if (typeof url !== "string" || !url) return false;
    try {
        const parsed = new URL(url);
        return parsed.hostname === AMPLENOTE_IMAGE_HOST || parsed.hostname.endsWith(`.${AMPLENOTE_IMAGE_HOST}`);
    } catch {
        return false;
    }
}

/**
 * Trigger a browser download of a text file prefixed with timestamp.
 * Uses delayed revocation (1500ms) for Safari/Firefox compatibility.
 * @param {string} resultText
 * @param {string} filename
 * @param {{ YYYYMMDD: string, HHMMSS: string }} timestamp
 * @param {string} [mimeType="text/plain;charset=utf-8"]
 */
export function downloadTextFile(resultText, filename, { YYYYMMDD, HHMMSS }, mimeType = "text/plain;charset=utf-8") {
    const blob = new Blob([resultText], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.style.display = "none";
    link.href = objectUrl;
    link.download = `${YYYYMMDD}_${HHMMSS}_${filename}`;
    const container = document.body || document.documentElement;
    container.appendChild(link);
    link.click();
    setTimeout(() => {
        link.remove();
        URL.revokeObjectURL(objectUrl);
    }, DOWNLOAD_REVOKE_DELAY_MS);
}
