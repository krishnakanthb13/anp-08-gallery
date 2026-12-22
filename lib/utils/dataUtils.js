/**
 * Remove duplicate entries from an array based on JSON serialization.
 * @param {Array} array
 * @returns {Array}
 */
export function removeDuplicates(array) {
    const seen = new Set();
    return array.filter(item => {
        const serialized = JSON.stringify(item);
        if (seen.has(serialized)) {
            return false;
        } else {
            seen.add(serialized);
            return true;
        }
    });
}

/**
 * Trigger a browser download of a text file prefixed with timestamp.
 * @param {string} resultText
 * @param {string} filename
 * @param {{ YYMMDD: string, HHMMSS: string }} timestamp
 */
export function downloadTextFile(resultText, filename, { YYMMDD, HHMMSS }) {
    const blob = new Blob([resultText], { type: "text/plain;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${YYMMDD}_${HHMMSS}_${filename}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
}
