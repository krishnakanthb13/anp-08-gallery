const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Format a date-time value as "DD MMM YYYY - HH:MM:SS AM/PM".
 * @param {string|number|Date} dateTimeStr
 * @returns {string}
 */
export function formatDateTime(dateTimeStr) {
    const date = new Date(dateTimeStr);
    if (Number.isNaN(date.getTime())) return "Invalid Date";
    const dd = String(date.getDate()).padStart(2, "0");
    const mmm = SHORT_MONTHS[date.getMonth()];
    const yyyy = date.getFullYear();
    const h24 = date.getHours();
    const ampm = h24 >= 12 ? "PM" : "AM";
    const hh = String(h24 % 12 || 12).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    const ss = String(date.getSeconds()).padStart(2, "0");
    return `${dd} ${mmm} ${yyyy} - ${hh}:${mm}:${ss} ${ampm}`;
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
