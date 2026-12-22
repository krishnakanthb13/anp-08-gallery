/**
 * Format a date-time value as a locale-specific string.
 * @param {string|number|Date} dateTimeStr
 * @returns {string}
 */
export function formatDateTime(dateTimeStr) {
    const date = new Date(dateTimeStr);
    return date.toLocaleString();
}

/**
 * Get the current date and time formatted as YYMMDD and HHMMSS.
 * @returns {{ YYMMDD: string, HHMMSS: string }}
 */
export function getCurrentDateTime() {
    const now = new Date();
    const YYMMDD = now.toLocaleDateString('en-GB').split('/').reverse().join('');
    const HHMMSS = now.toLocaleTimeString('en-GB', { hour12: false }).replace(/:/g, '');
    return { YYMMDD, HHMMSS };
}
